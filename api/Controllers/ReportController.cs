using System.Linq;
using System.Threading.Tasks;
using api.data.Entities;
using api.data.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReportController(IRepositoryWrapper repo) : ControllerBase
    {
        private readonly IRepositoryWrapper _repo = repo;

        [HttpGet("attempt/{attemptId}")]
        [Authorize(Roles = "Condidat,Formateur,CompanyAdmin")]
        public async Task<IActionResult> GetByAttempt(int attemptId)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var report = await _repo.AttemptReport.GetByAttempt(attemptId);
            if (report == null) return NotFound();

            var attempt = await _repo.CandidateAttempt.Get(attemptId);
            if (attempt == null) return NotFound();

            var isCandidate = await _repo.UserManager.IsInRoleAsync(user, "Condidat");
            if (isCandidate && attempt.CandidateId != user.Id)
            {
                return Forbid();
            }

            if (!isCandidate)
            {
                var campaign = await _repo.Campaign.Get(attempt.CampaignId);
                if (campaign == null || campaign.CompanyId != user.CompanyId)
                {
                    return Forbid();
                }
            }

            return Ok(report);
        }

        [HttpGet("campaign/{campaignId}")]
        [Authorize(Roles = "Formateur,CompanyAdmin")]
        public async Task<IActionResult> GetByCampaign(int campaignId)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            var campaign = await _repo.Campaign.GetWithCandidates(campaignId);
            if (campaign == null) return NotFound();
            if (campaign.CompanyId != user.CompanyId) return Forbid();
            if (await _repo.UserManager.IsInRoleAsync(user, "Formateur") && campaign.CreatedById != user.Id)
            {
                return Forbid();
            }

            // Tous les candidats invités (hors retrait)
            var candidateLinks = campaign.CampaignCandidates
                .Where(cc => cc.Enable && cc.Status != CampaignCandidateStatus.Withdrawn)
                .ToList();

            if (!candidateLinks.Any())
                return Ok(new { Attempts = new List<object>(), GroupAverageScore = 0, PassRate = 0 });

            // Tentatives soumises — meilleure tentative par candidat
            var submitted = _repo.CandidateAttempt.GetAllAsQueryable()
                .Where(a => a.CampaignId == campaignId && a.Status == AttemptStatus.Submitted && a.Enable)
                .Include(a => a.Questionnaire)
                .Include(a => a.Report)
                .ToList();

            var bestByCandidateId = submitted
                .GroupBy(a => a.CandidateId)
                .ToDictionary(g => g.Key, g => g.OrderByDescending(a => a.Percentage).First());

            // Stats calculées uniquement sur les soumissions
            var groupAverageScore = submitted.Any() ? submitted.Average(a => a.Percentage) : 0;
            var passRate = submitted.Any()
                ? (submitted.Count(a => a.Passed) / (decimal)submitted.Count) * 100
                : 0;

            return Ok(new
            {
                Attempts = candidateLinks.Select(cc =>
                {
                    bestByCandidateId.TryGetValue(cc.CandidateId, out var a);
                    return new
                    {
                        Id                = a?.Id ?? 0,
                        CandidateId       = cc.CandidateId,
                        candidateName     = cc.Candidate?.UserName ?? "Unknown",
                        candidateEmail    = cc.Candidate?.Email,
                        QuestionnaireId   = a?.QuestionnaireId,
                        questionnaireTitle = a?.Questionnaire?.Title,
                        AttemptNumber     = a?.AttemptNumber ?? 0,
                        Percentage        = a?.Percentage ?? 0m,
                        Passed            = a?.Passed ?? false,
                        status            = a != null ? a.Status.ToString() : cc.Status.ToString(),
                        StartedAt         = a?.StartedAt ?? cc.InvitedAt,
                        SubmittedAt       = a?.SubmittedAt,
                        hasSubmission     = a != null,
                        aiStrengths       = a?.Report?.AiStrengths,
                        aiRecommendations = a?.Report?.AiRecommendations,
                        hasAiReport       = a?.Report != null && (a.Report.AiStrengths != null || a.Report.AiRecommendations != null),
                    };
                }).ToList(),
                GroupAverageScore = groupAverageScore,
                PassRate = passRate
            });
        }

        [HttpGet("candidate/{candidateId}")]
        [Authorize(Roles = "Formateur,CompanyAdmin")]
        public async Task<IActionResult> GetByCandidate(int candidateId)
        {
            var user = await _repo.UserManager.GetUserAsync(User);
            if (user == null) return Unauthorized();

            // Ideally fetch user then attempts across all campaigns within COMPANY context
            var attempts = _repo.CandidateAttempt.GetAllAsQueryable()
                .Where(a => a.CandidateId == candidateId && a.Enable)
                .ToList();

            var companyCampaignIds = _repo.Campaign.GetAllAsQueryable()
                .Where(c => c.CompanyId == user.CompanyId && c.Enable)
                .Select(c => c.Id)
                .ToList();

            var filteredAttempts = attempts.Where(a => companyCampaignIds.Contains(a.CampaignId)).ToList();

            return Ok(filteredAttempts);
        }
    }
}
