using api.data;
using api.data.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace api.Controllers
{
    [ApiController]
    [Route("api/admin")]
    [Authorize(Roles = "Admin")]
    public class AdminController(ApplicationContext db) : ControllerBase
    {
        private readonly ApplicationContext _db = db;

        // GET /api/admin/settings
        [HttpGet("settings")]
        public async Task<IActionResult> GetSettings()
        {
            var s = await _db.PlatformSettings.FindAsync(1);
            if (s == null)
            {
                s = new PlatformSettings { Id = 1, UpdatedAt = DateTime.UtcNow };
                _db.PlatformSettings.Add(s);
                await _db.SaveChangesAsync();
            }
            return Ok(s);
        }

        // PUT /api/admin/settings
        [HttpPut("settings")]
        public async Task<IActionResult> UpdateSettings([FromBody] PlatformSettings dto)
        {
            var s = await _db.PlatformSettings.FindAsync(1);
            if (s == null)
            {
                s = new PlatformSettings { Id = 1 };
                _db.PlatformSettings.Add(s);
            }

            s.PlatformName      = dto.PlatformName;
            s.Lang              = dto.Lang;
            s.Maintenance       = dto.Maintenance;
            s.PublicRegistration = dto.PublicRegistration;
            s.EmailVerification = dto.EmailVerification;
            s.DefaultRole       = dto.DefaultRole;
            s.MaxAttempts       = Math.Clamp(dto.MaxAttempts, 1, 10);
            s.SessionTimeout    = dto.SessionTimeout;
            s.JwtExpiry         = dto.JwtExpiry;
            s.ForceHttps        = dto.ForceHttps;
            s.AllowTabSwitch    = dto.AllowTabSwitch;
            s.InviteEmails      = dto.InviteEmails;
            s.ResultEmails      = dto.ResultEmails;
            s.ReminderEmails    = dto.ReminderEmails;
            s.AdminDigest       = dto.AdminDigest;
            s.UpdatedAt         = DateTime.UtcNow;

            await _db.SaveChangesAsync();
            return Ok(s);
        }

        // POST /api/admin/reset-attempts
        // Soft-deletes all attempts/answers/reports/certificates and resets candidate statuses
        [HttpPost("reset-attempts")]
        public async Task<IActionResult> ResetAttempts()
        {
            var now = DateTime.UtcNow;

            await _db.AttemptAnswers
                .Where(a => a.Enable)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(a => a.Enable, false)
                    .SetProperty(a => a.DeletedAt, now));

            await _db.AttemptReports
                .Where(r => r.Enable)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(r => r.Enable, false)
                    .SetProperty(r => r.DeletedAt, now));

            await _db.Certificates
                .Where(c => c.Enable)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(c => c.Enable, false)
                    .SetProperty(c => c.DeletedAt, now));

            var attemptCount = await _db.CandidateAttempts
                .Where(a => a.Enable)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(a => a.Enable, false)
                    .SetProperty(a => a.DeletedAt, now));

            await _db.CampaignCandidates
                .Where(cc => cc.Enable)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(cc => cc.Status, CampaignCandidateStatus.Invited));

            await _db.Campaigns
                .Where(c => c.Enable)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(c => c.CompletedCount, 0)
                    .SetProperty(c => c.PassedCount, 0));

            return Ok(new { affected = attemptCount });
        }

        // POST /api/admin/archive-campaigns
        // Archives all non-Draft, non-already-Archived campaigns
        [HttpPost("archive-campaigns")]
        public async Task<IActionResult> ArchiveCampaigns()
        {
            var count = await _db.Campaigns
                .Where(c => c.Enable
                    && c.Status != CampaignStatus.Draft
                    && c.Status != CampaignStatus.Archived)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(c => c.Status, CampaignStatus.Archived)
                    .SetProperty(c => c.UpdatedAt, DateTime.UtcNow));

            return Ok(new { affected = count });
        }

        // POST /api/admin/wipe
        // Full data wipe: deletes all attempt data, candidates, and archives all campaigns
        [HttpPost("wipe")]
        public async Task<IActionResult> WipeAll()
        {
            var now = DateTime.UtcNow;

            await _db.AttemptAnswers
                .Where(a => a.Enable)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(a => a.Enable, false)
                    .SetProperty(a => a.DeletedAt, now));

            await _db.AttemptReports
                .Where(r => r.Enable)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(r => r.Enable, false)
                    .SetProperty(r => r.DeletedAt, now));

            await _db.Certificates
                .Where(c => c.Enable)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(c => c.Enable, false)
                    .SetProperty(c => c.DeletedAt, now));

            await _db.CandidateAttempts
                .Where(a => a.Enable)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(a => a.Enable, false)
                    .SetProperty(a => a.DeletedAt, now));

            await _db.CampaignCandidates
                .Where(cc => cc.Enable)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(cc => cc.Enable, false)
                    .SetProperty(cc => cc.DeletedAt, now));

            await _db.Campaigns
                .Where(c => c.Enable && c.Status != CampaignStatus.Draft)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(c => c.Status, CampaignStatus.Archived)
                    .SetProperty(c => c.UpdatedAt, now)
                    .SetProperty(c => c.InvitedCount, 0)
                    .SetProperty(c => c.CompletedCount, 0)
                    .SetProperty(c => c.PassedCount, 0));

            return Ok();
        }
    }
}
