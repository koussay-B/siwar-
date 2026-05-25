// Fichier backend: .\api\data\Repositories\CampaignRepo\CampaignRepository.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using api.data.Entities;
using Microsoft.EntityFrameworkCore;

namespace api.data.Repositories.CampaignRepo
{
    public class CampaignRepository : BaseRepository<Campaign>, ICampaignRepository
    {
        private readonly ApplicationContext _context;

        public CampaignRepository(ApplicationContext context) : base(context)
        {
            _context = context;
        }

        public async Task<Campaign?> GetWithCandidates(int id)
        {
            return await _context.Campaigns
                .Include(c => c.CampaignCandidates)
                    .ThenInclude(cc => cc.Candidate)
                .FirstOrDefaultAsync(c => c.Id == id && c.Enable);
        }

        public async Task<Campaign?> GetWithQuestionnaires(int id)
        {
            return await _context.Campaigns
                .Include(c => c.CampaignQuestionnaires.Where(cq => cq.Enable).OrderBy(cq => cq.Order))
                    .ThenInclude(cq => cq.Questionnaire)
                .FirstOrDefaultAsync(c => c.Id == id && c.Enable);
        }

        public async Task<IList<Campaign>> GetByCompany(int companyId)
        {
            return await _context.Campaigns
                .Include(c => c.CampaignQuestionnaires.Where(cq => cq.Enable))
                .Where(c => c.CompanyId == companyId && c.Enable)
                .ToListAsync();
        }

        public async Task<IList<Campaign>> GetActiveCampaigns(int companyId)
        {
            var now = DateTime.UtcNow;
            return await _context.Campaigns
                .Where(c => c.CompanyId == companyId
                            && c.Enable
                            && c.Status == CampaignStatus.Active
                            && c.AvailableFrom <= now
                            && c.AvailableUntil >= now)
                .ToListAsync();
        }

        public async Task<int> CloseExpiredActiveCampaigns(DateTime utcNow)
        {
            return await _context.Campaigns
                .Where(c => c.Enable
                            && c.Status == CampaignStatus.Active
                            && c.AvailableUntil <= utcNow)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(c => c.Status, CampaignStatus.Closed)
                    .SetProperty(c => c.UpdatedAt, utcNow));
        }

        public async Task<int> CloseExpiredScheduledCampaigns(DateTime utcNow)
        {
            return await _context.Campaigns
                .Where(c => c.Enable
                            && c.Status == CampaignStatus.Scheduled
                            && c.AvailableUntil <= utcNow)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(c => c.Status, CampaignStatus.Closed)
                    .SetProperty(c => c.UpdatedAt, utcNow));
        }

        public async Task<int> ActivateScheduledCampaigns(DateTime utcNow)
        {
            return await _context.Campaigns
                .Where(c => c.Enable
                            && c.Status == CampaignStatus.Scheduled
                            && c.AvailableFrom <= utcNow
                            && c.AvailableUntil > utcNow)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(c => c.Status, CampaignStatus.Active)
                    .SetProperty(c => c.UpdatedAt, utcNow));
        }

        public async Task<bool> RemoveCandidate(int campaignId, int candidateId)
        {
            var cc = await _context.CampaignCandidates
                .FirstOrDefaultAsync(x => x.CampaignId == campaignId && x.CandidateId == candidateId && x.Enable);

            if (cc == null) return false;

            cc.Enable    = false;
            cc.DeletedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<CampaignQuestionnaire?> AddQuestionnaire(int campaignId, int questionnaireId, string? label, bool isRequired)
        {
            var existing = await _context.CampaignQuestionnaires
                .FirstOrDefaultAsync(cq => cq.CampaignId == campaignId && cq.QuestionnaireId == questionnaireId && cq.Enable);
            if (existing != null) return existing;

            var maxOrder = await _context.CampaignQuestionnaires
                .Where(cq => cq.CampaignId == campaignId && cq.Enable)
                .MaxAsync(cq => (int?)cq.Order) ?? 0;

            var entry = new CampaignQuestionnaire
            {
                CampaignId      = campaignId,
                QuestionnaireId = questionnaireId,
                Order           = maxOrder + 1,
                Label           = label,
                IsRequired      = isRequired,
                CreatedAt       = DateTime.UtcNow,
                Enable          = true,
            };

            _context.CampaignQuestionnaires.Add(entry);
            await _context.SaveChangesAsync();
            return entry;
        }

        public async Task<bool> RemoveQuestionnaire(int campaignId, int questionnaireId)
        {
            var cq = await _context.CampaignQuestionnaires
                .FirstOrDefaultAsync(x => x.CampaignId == campaignId && x.QuestionnaireId == questionnaireId && x.Enable);

            if (cq == null) return false;

            cq.Enable    = false;
            cq.DeletedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task ReorderQuestionnaires(int campaignId, List<(int QuestionnaireId, int Order)> order)
        {
            var cqs = await _context.CampaignQuestionnaires
                .Where(cq => cq.CampaignId == campaignId && cq.Enable)
                .ToListAsync();

            foreach (var (qId, newOrder) in order)
            {
                var cq = cqs.FirstOrDefault(c => c.QuestionnaireId == qId);
                if (cq != null)
                {
                    cq.Order     = newOrder;
                    cq.UpdatedAt = DateTime.UtcNow;
                }
            }

            await _context.SaveChangesAsync();
        }
        public async Task SyncCampaignCounters(int companyId)
        {
            var now = DateTime.UtcNow;

            // 1. Force candidates who have any attempt (submitted, timedout, abandoned) to be 'Completed' (Status = 2)
            // PostgreSQL column names are quoted to handle PascalCase from EF Core.
            await _context.Database.ExecuteSqlRawAsync(@"
                UPDATE campaign_candidates 
                SET ""Status"" = 2 
                WHERE ""CampaignId"" IN (SELECT ""Id"" FROM campaigns WHERE ""CompanyId"" = {0} AND ""Enable"" = true)
                  AND ""Status"" != 2
                  AND ""Enable"" = true
                  AND EXISTS (SELECT 1 FROM candidate_attempts WHERE ""CampaignCandidateId"" = campaign_candidates.""Id"" AND ""Status"" != 0 AND ""Enable"" = true)", 
                companyId);

            // 2. Force candidates of closed campaigns to be 'Completed'
            await _context.Database.ExecuteSqlRawAsync(@"
                UPDATE campaign_candidates 
                SET ""Status"" = 2 
                WHERE ""CampaignId"" IN (SELECT ""Id"" FROM campaigns WHERE ""CompanyId"" = {0} AND ""Status"" = 3 AND ""Enable"" = true)
                  AND ""Status"" != 2
                  AND ""Enable"" = true", 
                companyId);

            // 3. Force update CompletedCount in campaigns table
            await _context.Database.ExecuteSqlRawAsync(@"
                UPDATE campaigns
                SET ""CompletedCount"" = (SELECT COUNT(*) FROM campaign_candidates WHERE ""CampaignId"" = campaigns.""Id"" AND ""Status"" = 2 AND ""Enable"" = true)
                WHERE ""CompanyId"" = {0} AND ""Enable"" = true",
                companyId);

            // 4. Force update InvitedCount (just in case)
            await _context.Database.ExecuteSqlRawAsync(@"
                UPDATE campaigns
                SET ""InvitedCount"" = (SELECT COUNT(*) FROM campaign_candidates WHERE ""CampaignId"" = campaigns.""Id"" AND ""Enable"" = true)
                WHERE ""CompanyId"" = {0} AND ""Enable"" = true",
                companyId);

            // 5. Recalculate PassedCount - use EF for this part as it depends on multiple questionnaires
            var campaigns = await _context.Campaigns
                .Where(c => c.CompanyId == companyId && c.Enable)
                .ToListAsync();

            foreach (var campaign in campaigns)
            {
                var campaignWithQ = await GetWithQuestionnaires(campaign.Id);
                var enabledQIds = campaignWithQ?.CampaignQuestionnaires
                    .Where(cq => cq.Enable)
                    .Select(cq => cq.QuestionnaireId)
                    .ToHashSet() ?? new HashSet<int>();

                var requiredQIds = campaignWithQ?.CampaignQuestionnaires
                    .Where(cq => cq.Enable && cq.IsRequired)
                    .Select(cq => cq.QuestionnaireId)
                    .ToHashSet() ?? new HashSet<int>();
                
                var effectiveRequiredQIds = requiredQIds.Count > 0 ? requiredQIds : enabledQIds;

                if (effectiveRequiredQIds.Count == 0) continue;

                var completedCandidatesWithAttempts = await _context.CampaignCandidates
                    .Where(cc => cc.CampaignId == campaign.Id && cc.Enable && cc.Status == CampaignCandidateStatus.Completed)
                    .Include(cc => cc.Attempts)
                    .ToListAsync();

                int actualPassed = 0;
                foreach (var cc in completedCandidatesWithAttempts)
                {
                    var passedQIds = cc.Attempts
                        .Where(a => a.Status == AttemptStatus.Submitted && a.Passed)
                        .Select(a => a.QuestionnaireId)
                        .ToHashSet();

                    if (effectiveRequiredQIds.All(qid => passedQIds.Contains(qid)))
                    {
                        actualPassed++;
                    }
                }

                if (campaign.PassedCount != actualPassed)
                {
                    campaign.PassedCount = actualPassed;
                    campaign.UpdatedAt = DateTime.UtcNow;
                }
            }

            await _context.SaveChangesAsync();
        }
    }
}
