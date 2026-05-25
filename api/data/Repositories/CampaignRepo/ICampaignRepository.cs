// Fichier backend: .\api\data\Repositories\CampaignRepo\ICampaignRepository.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.Collections.Generic;
using System.Threading.Tasks;
using api.data.Entities;

namespace api.data.Repositories.CampaignRepo
{
    public interface ICampaignRepository : IBaseRepository<Campaign>
    {
        Task<Campaign?> GetWithCandidates(int id);
        Task<Campaign?> GetWithQuestionnaires(int id);
        Task<IList<Campaign>> GetByCompany(int companyId);
        Task<IList<Campaign>> GetActiveCampaigns(int companyId);
        Task<int> ActivateScheduledCampaigns(DateTime utcNow);
        Task<int> CloseExpiredActiveCampaigns(DateTime utcNow);
        Task<int> CloseExpiredScheduledCampaigns(DateTime utcNow);
        Task<bool> RemoveCandidate(int campaignId, int candidateId);
        Task<CampaignQuestionnaire?> AddQuestionnaire(int campaignId, int questionnaireId, string? label, bool isRequired);
        Task<bool> RemoveQuestionnaire(int campaignId, int questionnaireId);
        Task ReorderQuestionnaires(int campaignId, List<(int QuestionnaireId, int Order)> order);
        Task SyncCampaignCounters(int companyId);
    }
}
