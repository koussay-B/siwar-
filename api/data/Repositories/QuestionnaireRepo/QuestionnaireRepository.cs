// Fichier backend: .\api\data\Repositories\QuestionnaireRepo\QuestionnaireRepository.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using api.data.Entities;
using Microsoft.EntityFrameworkCore;

namespace api.data.Repositories.QuestionnaireRepo
{
    public class QuestionnaireRepository : BaseRepository<Questionnaire>, IQuestionnaireRepository
    {
        private readonly ApplicationContext _context;

        public QuestionnaireRepository(ApplicationContext context) : base(context)
        {
            _context = context;
        }

        public async Task<Questionnaire?> GetWithQuestions(int id)
        {
            var questionnaire = await _context.Questionnaires
                .Include(q => q.QuestionnaireQuestions.Where(qq => qq.Enable))
                    .ThenInclude(qq => qq.Question)
                        .ThenInclude(q => q!.Choices)
                .Include(q => q.CampaignQuestionnaires.Where(cq => cq.Enable))
                    .ThenInclude(cq => cq.Campaign)
                .FirstOrDefaultAsync(q => q.Id == id && q.Enable);

            if (questionnaire != null)
            {
                var now = DateTime.UtcNow;
                questionnaire.IsUsedInActiveCampaign = questionnaire.CampaignQuestionnaires
                    .Any(cq => cq.Enable && cq.Campaign?.Enable == true && cq.Campaign.AvailableUntil > now);
            }

            return questionnaire;
        }

        public async Task<IList<Questionnaire>> GetByCompany(int companyId)
        {
            var questionnaires = await _context.Questionnaires
                .Include(q => q.QuestionnaireQuestions.Where(qq => qq.Enable))
                .Include(q => q.CampaignQuestionnaires.Where(cq => cq.Enable))
                    .ThenInclude(cq => cq.Campaign)
                .Where(q => q.CompanyId == companyId && q.Enable)
                .ToListAsync();

            var now = DateTime.UtcNow;
            foreach (var questionnaire in questionnaires)
            {
                questionnaire.IsUsedInActiveCampaign = questionnaire.CampaignQuestionnaires
                    .Any(cq => cq.Enable && cq.Campaign?.Enable == true && cq.Campaign.AvailableUntil > now);
            }

            return questionnaires;
        }
    }
}
