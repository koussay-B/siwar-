// Fichier backend: .\api\Controllers\CampaignController.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using api.data;
using api.data.Entities;
using api.data.Repositories;
using api.services.EmailService;
using api.services.NotificationService;
using api.services.RealtimeService;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CampaignController(
        IRepositoryWrapper repo,
        ApplicationContext db,
        IEmailService emailService,
        INotificationService notificationService,
        IRealtimeService realtimeService,
        IConfiguration config,
        ILogger<CampaignController> logger) : ControllerBase
    {
        private readonly ApplicationContext _db = db;
        private readonly IRepositoryWrapper _repo = repo;
        private readonly IEmailService _emailService = emailService;
        private readonly INotificationService _notificationService = notificationService;
        private readonly IRealtimeService _realtimeService = realtimeService;
        private readonly IConfiguration _config = config;
        private readonly ILogger<CampaignController> _logger = logger;

        // ── DTOs ────────────────────────────────────────────────────────────────

        public class InviteRequest
        {
            public List<int> UserIds { get; set; } = new();
        }

        public class CampaignCandidateDto
        {
            public int     CampaignCandidateId { get; set; }
            public int     CandidateId         { get; set; }
            public string  CandidateName       { get; set; } = string.Empty;
            public string  CandidateEmail      { get; set; } = string.Empty;
            public string? CandidateImageUrl   { get; set; }
            public string  Status              { get; set; } = string.Empty;
            public DateTime InvitedAt          { get; set; }
        }

        public class CampaignQuestionnaireDto
        {
            public int     Id                 { get; set; }
            public int     QuestionnaireId    { get; set; }
            public string  QuestionnaireTitle { get; set; } = string.Empty;
            public int     Order              { get; set; }
            public string? Label              { get; set; }
            public bool    IsRequired         { get; set; }
        }

        public class AddQuestionnaireRequest
        {
            public int     QuestionnaireId { get; set; }
            public string? Label           { get; set; }
            public bool    IsRequired      { get; set; } = true;
        }

        public class CreateCampaignQuestionnaireRequest
        {
            public int     QuestionnaireId { get; set; }
            public int     Order           { get; set; } = 1;
            public string? Label           { get; set; }
            public bool    IsRequired      { get; set; } = true;
        }

        public class CreateCampaignRequest
        {
            public string         Name             { get; set; } = string.Empty;
            public string?        Description      { get; set; }
            public DateTime       AvailableFrom    { get; set; }
            public DateTime       AvailableUntil   { get; set; }
            public string?        AllowedTimeSlots { get; set; }
            public bool           SendInviteEmail  { get; set; } = true;
            public int?           ReminderHoursBefore { get; set; }
            public CampaignStatus Status           { get; set; } = CampaignStatus.Draft;
            public decimal        PassingScorePercent { get; set; } = 60;
            public ScoringMode    ScoringMode      { get; set; } = ScoringMode.SumWeighted;
            public bool           AllowPartialScore { get; set; } = true;
            public int?           GlobalDurationMinutes { get; set; }
            public bool           ShowTimer        { get; set; } = true;
            public bool           AllowNavigationBack { get; set; } = true;
            public bool           RandomizeQuestions { get; set; }
            public bool           RandomizeChoices { get; set; }
            public bool           ShowQuestionScore { get; set; }
            public bool           ShowCorrectAfterEach { get; set; }
            public bool           ShowResultsImmediately { get; set; } = true;
            public bool           AllowTabSwitch   { get; set; }
            public int?           TabSwitchMaxCount { get; set; }
            public int            MaxAttempts      { get; set; } = 1;
            public int?           CooldownBetweenAttemptsMinutes { get; set; }
            public int?           ThemeId          { get; set; }
            public List<CreateCampaignQuestionnaireRequest> CampaignQuestionnaires { get; set; } = new();
        }

        public class ReorderQuestionnairesRequest
        {
            public List<ReorderItem> Items { get; set; } = new();
            public class ReorderItem
            {
                public int QuestionnaireId { get; set; }
                public int Order           { get; set; }
            }
        }

        // ── GET /api/campaign ────────────────────────────────────────────────

        [HttpGet]
        [Authorize(Roles = "CompanyAdmin,Formateur")]
        public async Task<IActionResult> GetCampaigns()
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null || user.CompanyId == null) return Unauthorized();

            // Stats healing for reporting
            await _repo.Campaign.SyncCampaignCounters((int)user.CompanyId);

            var campaigns = await _repo.Campaign.GetByCompany((int)user.CompanyId);
            return Ok(campaigns);
        }

        // ── GET /api/campaign/{id} ───────────────────────────────────────────

        [HttpGet("{id}")]
        [Authorize(Roles = "CompanyAdmin,Formateur")]
        public async Task<IActionResult> GetCampaign(int id)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            await ApplyCampaignDateTransitionsAndBroadcast();

            var campaign = await _repo.Campaign.GetWithCandidates(id);
            if (campaign == null) return NotFound();
            if (campaign.CompanyId != user.CompanyId) return Forbid();

            return Ok(campaign);
        }

        // ── POST /api/campaign ───────────────────────────────────────────────

        [HttpPost]
        [Authorize(Roles = "CompanyAdmin,Formateur")]
        public async Task<IActionResult> CreateCampaign([FromBody] CreateCampaignRequest campaignIn)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null || user.CompanyId == null) return Unauthorized();

            var requestedQuestionnaires = campaignIn.CampaignQuestionnaires
                .Where(cq => cq.QuestionnaireId > 0)
                .GroupBy(cq => cq.QuestionnaireId)
                .Select(g => g.First())
                .ToList();

            if (requestedQuestionnaires.Count == 0)
                return BadRequest("Campaign must contain at least one questionnaire.");

            var requestedQuestionnaireIds = requestedQuestionnaires
                .Select(cq => cq.QuestionnaireId)
                .ToList();

            var validQuestionnaireCount = await _db.Questionnaires
                .CountAsync(q => requestedQuestionnaireIds.Contains(q.Id)
                                 && q.CompanyId == user.CompanyId
                                 && q.Enable);

            if (validQuestionnaireCount != requestedQuestionnaireIds.Count)
                return BadRequest("One or more questionnaires were not found or do not belong to your company.");

            if (campaignIn.AvailableFrom >= campaignIn.AvailableUntil)
                return BadRequest("AvailableFrom must be before AvailableUntil.");

            var inviteEmailsAllowed = await _db.Companies
                .Where(c => c.Id == user.CompanyId)
                .Select(c => c.InviteEmails)
                .FirstOrDefaultAsync();

            var campaign = new Campaign
            {
                Name                           = campaignIn.Name,
                Description                    = campaignIn.Description,
                AvailableFrom                  = campaignIn.AvailableFrom,
                AvailableUntil                 = campaignIn.AvailableUntil,
                AllowedTimeSlots               = campaignIn.AllowedTimeSlots,
                SendInviteEmail                = inviteEmailsAllowed && campaignIn.SendInviteEmail,
                ReminderHoursBefore            = campaignIn.ReminderHoursBefore,
                Status                         = ResolveDateDrivenStatus(
                campaignIn.Status,
                campaignIn.AvailableFrom,
                campaignIn.AvailableUntil,
                DateTime.UtcNow),
                PassingScorePercent            = campaignIn.PassingScorePercent,
                ScoringMode                    = campaignIn.ScoringMode,
                AllowPartialScore              = campaignIn.AllowPartialScore,
                GlobalDurationMinutes          = campaignIn.GlobalDurationMinutes,
                ShowTimer                      = campaignIn.ShowTimer,
                AllowNavigationBack            = campaignIn.AllowNavigationBack,
                RandomizeQuestions             = campaignIn.RandomizeQuestions,
                RandomizeChoices               = campaignIn.RandomizeChoices,
                ShowQuestionScore              = campaignIn.ShowQuestionScore,
                ShowCorrectAfterEach           = campaignIn.ShowCorrectAfterEach,
                ShowResultsImmediately         = campaignIn.ShowResultsImmediately,
                AllowTabSwitch                 = campaignIn.AllowTabSwitch,
                TabSwitchMaxCount              = campaignIn.TabSwitchMaxCount,
                MaxAttempts                    = campaignIn.MaxAttempts,
                CooldownBetweenAttemptsMinutes = campaignIn.CooldownBetweenAttemptsMinutes,
                ThemeId                        = campaignIn.ThemeId,
                CompanyId                      = (int)user.CompanyId,
                CreatedById                    = user.Id,
            };

            campaign.CampaignQuestionnaires = requestedQuestionnaires
                .Select((cq, index) => new CampaignQuestionnaire
                {
                    QuestionnaireId = cq.QuestionnaireId,
                    Order           = cq.Order > 0 ? cq.Order : index + 1,
                    Label           = cq.Label,
                    IsRequired      = cq.IsRequired,
                    CreatedAt       = DateTime.UtcNow,
                    Enable          = true,
                })
                .OrderBy(cq => cq.Order)
                .ToList();

            var created = await _repo.Campaign.Create(campaign);
            await _realtimeService.BroadcastDataChangedAsync("campaign", "created", created.CompanyId, created.Id, created.CreatedById);
            return Ok(created);
        }

        // ── GET /api/campaign/{id}/candidates ───────────────────────────────

        [HttpGet("{id}/candidates")]
        [Authorize(Roles = "CompanyAdmin,Formateur")]
        public async Task<IActionResult> GetCandidates(int id)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var campaign = await _repo.Campaign.GetWithCandidates(id);
            if (campaign == null) return NotFound();
            if (campaign.CompanyId != user.CompanyId) return Forbid();

            var result = campaign.CampaignCandidates
                .Where(cc => cc.Enable)
                .Select(cc => new CampaignCandidateDto
                {
                    CampaignCandidateId = cc.Id,
                    CandidateId         = cc.CandidateId,
                    CandidateName       = cc.Candidate?.UserName ?? "Unknown",
                    CandidateEmail      = cc.Candidate?.Email    ?? "",
                    CandidateImageUrl   = cc.Candidate?.ImageUrl,
                    Status              = cc.Status.ToString(),
                    InvitedAt           = cc.InvitedAt,
                })
                .ToList();

            return Ok(result);
        }

        // ── DELETE /api/campaign/{id}/candidates/{candidateId} ──────────────

        [HttpDelete("{id}/candidates/{candidateId}")]
        [Authorize(Roles = "CompanyAdmin,Formateur")]
        public async Task<IActionResult> RemoveCandidate(int id, int candidateId)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var campaign = await _repo.Campaign.Get(id);
            if (campaign == null) return NotFound();
            if (campaign.CompanyId != user.CompanyId) return Forbid();

            var removed = await _repo.Campaign.RemoveCandidate(id, candidateId);
            if (!removed) return NotFound("Candidate not found in this campaign.");

            // Recount after removal
            var freshCampaign = await _repo.Campaign.GetWithCandidates(id);
            if (freshCampaign != null)
            {
                freshCampaign.InvitedCount = freshCampaign.CampaignCandidates.Count(cc => cc.Enable);
                await _repo.Campaign.Update(freshCampaign);
            }

            await _realtimeService.BroadcastDataChangedAsync("campaign", "candidate-removed", campaign.CompanyId, campaign.Id, user.Id);
            return Ok();
        }

        // ── POST /api/campaign/{id}/invite ───────────────────────────────────

        [HttpPost("{id}/invite")]
        [Authorize(Roles = "CompanyAdmin,Formateur")]
        public async Task<IActionResult> Invite(int id, [FromBody] InviteRequest request)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var campaign = await _repo.Campaign.GetWithCandidates(id);
            if (campaign == null) return NotFound();
            if (campaign.CompanyId != user.CompanyId) return Forbid();

            var emailsToSend = new List<SendTemplatedEmailRequest>();
            var invitedCandidateIds = new List<int>();
            var frontendUrl = (_config["AppSettings:FrontendUrl"] ?? "http://localhost:5173").TrimEnd('/');
            var companyInfo = await _db.Companies
                .Where(c => c.Id == campaign.CompanyId)
                .Select(c => new { c.Name, c.InviteEmails })
                .FirstOrDefaultAsync();
            var companyName = companyInfo?.Name ?? "Evalo Me";

            var platformSettings = await _db.PlatformSettings.FindAsync(1);
            var inviteEmailsEnabled = (platformSettings?.InviteEmails ?? true) && (companyInfo?.InviteEmails ?? true);

            foreach (var candidateId in request.UserIds)
            {
                var candidate = await _repo.UserManager.FindByIdAsync(candidateId.ToString());
                if (candidate == null || candidate.CompanyId != user.CompanyId)
                    continue;

                // Skip if already invited
                if (campaign.CampaignCandidates.Any(cc => cc.CandidateId == candidateId && cc.Enable))
                    continue;

                var cc = new CampaignCandidate
                {
                    CampaignId  = id,
                    CandidateId = candidateId,
                    InvitedAt   = DateTime.UtcNow,
                    InviteToken = Guid.NewGuid().ToString("N"),
                    Status      = CampaignCandidateStatus.Invited
                };

                campaign.CampaignCandidates.Add(cc);
                invitedCandidateIds.Add(candidateId);

                if (campaign.SendInviteEmail)
                {
                    await _notificationService.SendNotificationAsync(
                        candidateId,
                        "New Campaign Invitation",
                        $"You have been invited to campaign: {campaign.Name}",
                        NotificationType.Info,
                        "/candidat/tests");

                    if (inviteEmailsEnabled && !string.IsNullOrWhiteSpace(candidate.Email))
                    {
                        emailsToSend.Add(new SendTemplatedEmailRequest
                        {
                            ToEmail      = candidate.Email,
                            Subject      = $"Invitation a la campagne: {campaign.Name}",
                            TemplatePath = "templates/CampaignInviteEmail.html",
                            Variables    = new Dictionary<string, string>
                            {
                                { "candidateName", candidate.UserName ?? candidate.Email },
                                { "campaignName",  campaign.Name },
                                { "startDate",     FormatLocalDateTime(campaign.AvailableFrom) },
                                { "timeUntilTest", FormatTimeUntil(campaign.AvailableFrom) },
                                { "calculatedAt",   FormatLocalDateTime(DateTime.UtcNow) },
                                { "actionUrl",     $"{frontendUrl}/candidat/campaign/{campaign.Id}" },
                                { "companyName",   companyName },
                            }
                        });
                    }
                }
            }

            // Recount invited absolutely to avoid drift
            campaign.InvitedCount = campaign.CampaignCandidates.Count(cc => cc.Enable);
            await _repo.Campaign.Update(campaign);

            if (invitedCandidateIds.Count > 0)
            {
                await _realtimeService.BroadcastDataChangedAsync("campaign", "candidates-invited", campaign.CompanyId, campaign.Id, user.Id);
            }

            foreach (var email in emailsToSend)
            {
                try
                {
                    await _emailService.SendWithTemplate(email);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to send campaign invitation email to {Email} for campaign {CampaignId}", email.ToEmail, id);
                }
            }

            return Ok();
        }

        private static string FormatTimeUntil(DateTime startDateUtc)
        {
            var remaining = EnsureUtc(startDateUtc) - DateTime.UtcNow;
            if (remaining <= TimeSpan.Zero)
                return "Disponible maintenant";

            var days = remaining.Days;
            var hours = remaining.Hours;
            var minutes = remaining.Minutes;

            if (remaining.TotalMinutes < 1)
                return "Moins d'une minute";

            var parts = new List<string>();
            if (days > 0)
                parts.Add($"{days} {Pluralize(days, "jour", "jours")}");
            if (hours > 0)
                parts.Add($"{hours} {Pluralize(hours, "heure", "heures")}");
            if (days == 0 && minutes > 0)
                parts.Add($"{minutes} {Pluralize(minutes, "minute", "minutes")}");

            return string.Join(" ", parts);
        }

        private static string Pluralize(int value, string singular, string plural)
        {
            return value == 1 ? singular : plural;
        }

        private static string FormatLocalDateTime(DateTime utcDate)
        {
            return EnsureUtc(utcDate).ToLocalTime().ToString("yyyy-MM-dd HH:mm");
        }

        private static DateTime EnsureUtc(DateTime value)
        {
            return value.Kind switch
            {
                DateTimeKind.Utc => value,
                DateTimeKind.Local => value.ToUniversalTime(),
                _ => DateTime.SpecifyKind(value, DateTimeKind.Utc),
            };
        }

        // ── PUT /api/campaign/{id} ───────────────────────────────────────────

        private async Task ApplyCampaignDateTransitionsAndBroadcast()
        {
            var now = DateTime.UtcNow;
            var changed =
                await _repo.Campaign.ActivateScheduledCampaigns(now)
                + await _repo.Campaign.CloseExpiredActiveCampaigns(now)
                + await _repo.Campaign.CloseExpiredScheduledCampaigns(now);

            if (changed > 0)
            {
                await _realtimeService.BroadcastDataChangedAsync("campaign", "status-auto-updated");
            }
        }

        private static CampaignStatus ResolveDateDrivenStatus(
            CampaignStatus requested,
            DateTime availableFrom,
            DateTime availableUntil,
            DateTime utcNow)
        {
            if (requested is CampaignStatus.Draft or CampaignStatus.Closed or CampaignStatus.Archived)
                return requested;

            var from = EnsureUtc(availableFrom);
            var until = EnsureUtc(availableUntil);

            if (until <= utcNow)
                return CampaignStatus.Closed;

            return from <= utcNow ? CampaignStatus.Active : CampaignStatus.Scheduled;
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "CompanyAdmin,Formateur")]
        public async Task<IActionResult> UpdateCampaign(int id, [FromBody] Campaign campaignIn)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var campaign = await _repo.Campaign.Get(id);
            if (campaign == null) return NotFound();
            if (campaign.CompanyId != user.CompanyId) return Forbid();

            var inviteEmailsAllowed = await _db.Companies
                .Where(c => c.Id == user.CompanyId)
                .Select(c => c.InviteEmails)
                .FirstOrDefaultAsync();

            // Allow all edits regardless of status
            campaign.Name                = campaignIn.Name;
            campaign.Description         = campaignIn.Description;
            campaign.AvailableFrom       = campaignIn.AvailableFrom;
            campaign.AvailableUntil      = campaignIn.AvailableUntil;
            campaign.AllowedTimeSlots    = campaignIn.AllowedTimeSlots;
            campaign.SendInviteEmail     = inviteEmailsAllowed && campaignIn.SendInviteEmail;
            campaign.ReminderHoursBefore = campaignIn.ReminderHoursBefore;
            campaign.ThemeId             = campaignIn.ThemeId;
            campaign.Status              = ResolveDateDrivenStatus(
                campaignIn.Status,
                campaignIn.AvailableFrom,
                campaignIn.AvailableUntil,
                DateTime.UtcNow);

            // Test execution settings
            campaign.PassingScorePercent            = campaignIn.PassingScorePercent;
            campaign.ScoringMode                    = campaignIn.ScoringMode;
            campaign.AllowPartialScore              = campaignIn.AllowPartialScore;
            campaign.GlobalDurationMinutes          = campaignIn.GlobalDurationMinutes;
            campaign.ShowTimer                      = campaignIn.ShowTimer;
            campaign.AllowNavigationBack            = campaignIn.AllowNavigationBack;
            campaign.RandomizeQuestions             = campaignIn.RandomizeQuestions;
            campaign.RandomizeChoices               = campaignIn.RandomizeChoices;
            campaign.ShowQuestionScore              = campaignIn.ShowQuestionScore;
            campaign.ShowCorrectAfterEach           = campaignIn.ShowCorrectAfterEach;
            campaign.ShowResultsImmediately         = campaignIn.ShowResultsImmediately;
            campaign.AllowTabSwitch                 = campaignIn.AllowTabSwitch;
            campaign.TabSwitchMaxCount              = campaignIn.TabSwitchMaxCount;
            campaign.MaxAttempts                    = campaignIn.MaxAttempts;
            campaign.CooldownBetweenAttemptsMinutes = campaignIn.CooldownBetweenAttemptsMinutes;

            var updated = await _repo.Campaign.Update(campaign);
            await _realtimeService.BroadcastDataChangedAsync("campaign", "updated", updated.CompanyId, updated.Id, user.Id);
            return Ok(updated);
        }

        // ── PUT /api/campaign/{id}/status ────────────────────────────────────

        [HttpPut("{id}/status")]
        [Authorize(Roles = "Admin,CompanyAdmin,Formateur")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] CampaignStatus status)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var campaign = await _repo.Campaign.Get(id);
            if (campaign == null) return NotFound();

            var roles = await _repo.UserManager.GetRolesAsync(user);
            if (!roles.Contains("Admin") && campaign.CompanyId != user.CompanyId)
                return Forbid();

            campaign.Status = ResolveDateDrivenStatus(status, campaign.AvailableFrom, campaign.AvailableUntil, DateTime.UtcNow);
            var updated = await _repo.Campaign.Update(campaign);
            await _realtimeService.BroadcastDataChangedAsync("campaign", "status-updated", updated.CompanyId, updated.Id, user.Id);
            return Ok(updated);
        }

        // ── DELETE /api/campaign/{id} ────────────────────────────────────────

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,CompanyAdmin,Formateur")]
        public async Task<IActionResult> DeleteCampaign(int id)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var campaign = await _repo.Campaign.Get(id);
            if (campaign == null) return NotFound();

            var roles = await _repo.UserManager.GetRolesAsync(user);
            if (!roles.Contains("Admin") && campaign.CompanyId != user.CompanyId)
                return Forbid();

            // We allow deleting any campaign from the UI (Draft, Active, etc.)
            // because it is a soft-delete (Enable = false) that preserves data in the DB.
            await _repo.Campaign.Delete(id);
            await _realtimeService.BroadcastDataChangedAsync("campaign", "deleted", campaign.CompanyId, campaign.Id, user.Id);
            return Ok();
        }

        // ── GET /api/campaign/{id}/questionnaires ────────────────────────────

        [HttpGet("{id}/questionnaires")]
        [Authorize(Roles = "CompanyAdmin,Formateur")]
        public async Task<IActionResult> GetQuestionnaires(int id)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var campaign = await _repo.Campaign.GetWithQuestionnaires(id);
            if (campaign == null) return NotFound();
            if (campaign.CompanyId != user.CompanyId) return Forbid();

            var result = campaign.CampaignQuestionnaires
                .Where(cq => cq.Enable)
                .OrderBy(cq => cq.Order)
                .Select(cq => new CampaignQuestionnaireDto
                {
                    Id                 = cq.Id,
                    QuestionnaireId    = cq.QuestionnaireId,
                    QuestionnaireTitle = cq.Questionnaire?.Title ?? "Unknown",
                    Order              = cq.Order,
                    Label              = cq.Label,
                    IsRequired         = cq.IsRequired,
                })
                .ToList();

            return Ok(result);
        }

        // ── POST /api/campaign/{id}/questionnaires ───────────────────────────

        [HttpPost("{id}/questionnaires")]
        [Authorize(Roles = "CompanyAdmin,Formateur")]
        public async Task<IActionResult> AddQuestionnaire(int id, [FromBody] AddQuestionnaireRequest req)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var campaign = await _repo.Campaign.Get(id);
            if (campaign == null) return NotFound();
            if (campaign.CompanyId != user.CompanyId) return Forbid();

            var questionnaire = await _repo.Questionnaire.Get(req.QuestionnaireId);
            if (questionnaire == null || questionnaire.CompanyId != user.CompanyId)
                return BadRequest("Questionnaire not found or does not belong to your company.");

            var cq = await _repo.Campaign.AddQuestionnaire(id, req.QuestionnaireId, req.Label, req.IsRequired);

            await _realtimeService.BroadcastDataChangedAsync("campaign", "questionnaire-added", campaign.CompanyId, campaign.Id, user.Id);

            return Ok(new CampaignQuestionnaireDto
            {
                Id                 = cq!.Id,
                QuestionnaireId    = cq.QuestionnaireId,
                QuestionnaireTitle = questionnaire.Title,
                Order              = cq.Order,
                Label              = cq.Label,
                IsRequired         = cq.IsRequired,
            });
        }

        // ── DELETE /api/campaign/{id}/questionnaires/{questionnaireId} ───────

        [HttpDelete("{id}/questionnaires/{questionnaireId}")]
        [Authorize(Roles = "CompanyAdmin,Formateur")]
        public async Task<IActionResult> RemoveQuestionnaire(int id, int questionnaireId)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var campaign = await _repo.Campaign.Get(id);
            if (campaign == null) return NotFound();
            if (campaign.CompanyId != user.CompanyId) return Forbid();

            var activeQuestionnaireCount = await _db.CampaignQuestionnaires
                .CountAsync(x => x.CampaignId == id && x.Enable);
            if (activeQuestionnaireCount <= 1)
                return BadRequest("Campaign must contain at least one questionnaire.");

            var removed = await _repo.Campaign.RemoveQuestionnaire(id, questionnaireId);
            if (!removed) return NotFound("Questionnaire not found in this campaign.");

            await _realtimeService.BroadcastDataChangedAsync("campaign", "questionnaire-removed", campaign.CompanyId, campaign.Id, user.Id);
            return Ok();
        }

        // ── PUT /api/campaign/{id}/questionnaires/reorder ────────────────────

        [HttpPut("{id}/questionnaires/reorder")]
        [Authorize(Roles = "CompanyAdmin,Formateur")]
        public async Task<IActionResult> ReorderQuestionnaires(int id, [FromBody] ReorderQuestionnairesRequest req)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var campaign = await _repo.Campaign.Get(id);
            if (campaign == null) return NotFound();
            if (campaign.CompanyId != user.CompanyId) return Forbid();

            await _repo.Campaign.ReorderQuestionnaires(
                id,
                req.Items.Select(i => (i.QuestionnaireId, i.Order)).ToList()
            );

            await _realtimeService.BroadcastDataChangedAsync("campaign", "questionnaires-reordered", campaign.CompanyId, campaign.Id, user.Id);
            return Ok();
        }

        // ── GET /api/campaign/my ─────────────────────────────────────────────

        public class MyCampaignDto
        {
            public int    CampaignId          { get; set; }
            public string Name                { get; set; } = string.Empty;
            public string StartDate           { get; set; } = string.Empty;
            public string EndDate             { get; set; } = string.Empty;
            public string Status              { get; set; } = string.Empty;
            public string CandidateStatus     { get; set; } = string.Empty;
            public string TestStatus          { get; set; } = string.Empty;
            public string? LastAttemptStatus  { get; set; }
            public bool    Passed             { get; set; }
            public int    QuestionnairesCount { get; set; }
        }

        [HttpGet("my")]
        [Authorize(Roles = "Condidat")]
        public async Task<IActionResult> GetMyCampaigns()
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var now = DateTime.UtcNow;
            await ApplyCampaignDateTransitionsAndBroadcast();

            var links = await _db.CampaignCandidates
                .Where(cc => cc.CandidateId == user.Id && cc.Enable)
                .Include(cc => cc.Campaign)
                    .ThenInclude(c => c!.CampaignQuestionnaires)
                .ToListAsync();

            var campaignIds = links.Select(cc => cc.CampaignId).ToList();
            var attempts = await _db.CandidateAttempts
                .Where(a => a.CandidateId == user.Id && campaignIds.Contains(a.CampaignId) && a.Enable)
                .OrderByDescending(a => a.StartedAt)
                .ToListAsync();

            var expiredInProgressAttempts = attempts
                .Where(a => a.Status == AttemptStatus.InProgress
                            && a.ExpiresAt.HasValue
                            && a.ExpiresAt.Value <= now)
                .ToList();

            if (expiredInProgressAttempts.Any())
            {
                foreach (var attempt in expiredInProgressAttempts)
                {
                    attempt.Status = AttemptStatus.TimedOut;
                    attempt.UpdatedAt = now;
                }

                await _db.SaveChangesAsync();
            }

            var result = links.Select(cc =>
            {
                var campaignAttempts = attempts.Where(a => a.CampaignId == cc.CampaignId).ToList();
                var latestAttempt = campaignAttempts.FirstOrDefault();
                var requiredQuestionnaireIds = cc.Campaign?.CampaignQuestionnaires
                    .Where(cq => cq.Enable && cq.IsRequired)
                    .Select(cq => cq.QuestionnaireId)
                    .ToHashSet() ?? [];

                var passedQuestionnaireIds = campaignAttempts
                    .Where(a => a.Status == AttemptStatus.Submitted && a.Passed && a.QuestionnaireId.HasValue)
                    .Select(a => a.QuestionnaireId!.Value)
                    .ToHashSet();

                var passed = cc.Status == CampaignCandidateStatus.Completed
                             || (requiredQuestionnaireIds.Count > 0
                                 && requiredQuestionnaireIds.All(qid => passedQuestionnaireIds.Contains(qid)));

                var testStatus = passed
                    ? "Passed"
                    : latestAttempt?.Status == AttemptStatus.TimedOut
                        ? "TimedOut"
                        : latestAttempt?.Status == AttemptStatus.Abandoned
                            ? "Abandoned"
                            : latestAttempt?.Status == AttemptStatus.InProgress
                                ? "InProgress"
                                : cc.Campaign?.Status.ToString() ?? cc.Status.ToString();

                return new MyCampaignDto
                {
                    CampaignId          = cc.CampaignId,
                    Name                = cc.Campaign?.Name ?? string.Empty,
                    StartDate           = cc.Campaign?.AvailableFrom.ToString("O") ?? string.Empty,
                    EndDate             = cc.Campaign?.AvailableUntil.ToString("O") ?? string.Empty,
                    Status              = cc.Campaign?.Status.ToString() ?? string.Empty,
                    CandidateStatus     = cc.Status.ToString(),
                    TestStatus          = testStatus,
                    LastAttemptStatus   = latestAttempt?.Status.ToString(),
                    Passed              = passed,
                    QuestionnairesCount = cc.Campaign?.CampaignQuestionnaires.Count(cq => cq.Enable) ?? 0,
                };
            }).ToList();

            return Ok(result);
        }

        // ── GET /api/campaign/{id}/my-detail ────────────────────────────────

        public class CampaignQuestionnaireDetailDto
        {
            public int     QuestionnaireId   { get; set; }
            public string  Title             { get; set; } = string.Empty;
            public string? Label             { get; set; }
            public bool    IsRequired        { get; set; }
            public int     Order             { get; set; }
            public int     QuestionCount     { get; set; }
            public int?    DurationMinutes   { get; set; }
            public decimal PassingScore      { get; set; }
            public string  AttemptStatus     { get; set; } = "NotStarted";
            public int?    AttemptId         { get; set; }
            public decimal? Score            { get; set; }
            public bool?   Passed            { get; set; }
            public int     MaxAttempts       { get; set; } = 1;
            public int     AttemptsUsed      { get; set; } = 0;
            public int     RemainingAttempts { get; set; } = 0;
        }

        public class MyCampaignDetailDto
        {
            public int    CampaignId      { get; set; }
            public string Name            { get; set; } = string.Empty;
            public string Description     { get; set; } = string.Empty;
            public string StartDate       { get; set; } = string.Empty;
            public string EndDate         { get; set; } = string.Empty;
            public string Status          { get; set; } = string.Empty;
            public string CandidateStatus { get; set; } = string.Empty;
            public List<CampaignQuestionnaireDetailDto> Questionnaires { get; set; } = new();
        }

        [HttpGet("{id}/my-detail")]
        [Authorize(Roles = "Condidat")]
        public async Task<IActionResult> GetMyCampaignDetail(int id)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            await ApplyCampaignDateTransitionsAndBroadcast();

            var link = await _db.CampaignCandidates
                .Where(cc => cc.CandidateId == user.Id && cc.CampaignId == id && cc.Enable)
                .Include(cc => cc.Campaign)
                    .ThenInclude(c => c!.CampaignQuestionnaires)
                        .ThenInclude(cq => cq.Questionnaire)
                            .ThenInclude(q => q!.QuestionnaireQuestions)
                .FirstOrDefaultAsync();

            if (link == null) return NotFound("Campaign not found or you are not invited.");

            // Get all attempts for this candidate + campaign
            var attempts = await _db.CandidateAttempts
                .Where(a => a.CandidateId == user.Id && a.CampaignId == id)
                .OrderByDescending(a => a.StartedAt)
                .ToListAsync();

            var questionnaires = link.Campaign!.CampaignQuestionnaires
                .Where(cq => cq.Enable)
                .OrderBy(cq => cq.Order)
                .Select(cq =>
                {
                    var q = cq.Questionnaire;
                    var qAttempts = attempts.Where(a => a.QuestionnaireId == cq.QuestionnaireId).ToList();
                    var lastAttempt = qAttempts.OrderByDescending(a => a.StartedAt).FirstOrDefault();
                    var attemptsUsed = qAttempts.Count;
                    var campaign     = link.Campaign!;
                    var maxAttempts  = campaign.MaxAttempts;
                    var remaining    = maxAttempts == -1 ? -1 : Math.Max(0, maxAttempts - attemptsUsed);

                    return new CampaignQuestionnaireDetailDto
                    {
                        QuestionnaireId   = cq.QuestionnaireId,
                        Title             = q?.Title ?? "Unknown",
                        Label             = cq.Label,
                        IsRequired        = cq.IsRequired,
                        Order             = cq.Order,
                        QuestionCount     = q?.QuestionnaireQuestions.Count(qq => qq.Enable) ?? 0,
                        DurationMinutes   = campaign.GlobalDurationMinutes,
                        PassingScore      = campaign.PassingScorePercent,
                        AttemptStatus     = lastAttempt == null ? "NotStarted" : lastAttempt.Status.ToString(),
                        AttemptId         = lastAttempt?.Id,
                        Score             = lastAttempt?.Percentage,
                        Passed            = lastAttempt?.Passed,
                        MaxAttempts       = maxAttempts,
                        AttemptsUsed      = attemptsUsed,
                        RemainingAttempts = remaining,
                    };
                }).ToList();

            return Ok(new MyCampaignDetailDto
            {
                CampaignId      = id,
                Name            = link.Campaign.Name,
                Description     = link.Campaign.Description ?? string.Empty,
                StartDate       = link.Campaign.AvailableFrom.ToString("O"),
                EndDate         = link.Campaign.AvailableUntil.ToString("O"),
                Status          = link.Campaign.Status.ToString(),
                CandidateStatus = link.Status.ToString(),
                Questionnaires  = questionnaires,
            });
        }

        // ── GET /api/campaign/candidates/available ───────────────────────────

        [HttpGet("candidates/available")]
        [Authorize(Roles = "CompanyAdmin,Formateur")]
        public async Task<IActionResult> GetAvailableCandidates()
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null || user.CompanyId == null) return Unauthorized();

            var candidates = await _repo.UserManager.GetUsersInRoleAsync("Condidat");
            var result = candidates
                .Where(c => c.CompanyId == user.CompanyId)
                .OrderBy(c => c.UserName)
                .Select(c => new
                {
                    c.Id,
                    c.UserName,
                    c.Email,
                    c.ImageUrl,
                })
                .ToList();

            return Ok(result);
        }
    }
}
