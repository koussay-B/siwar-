// Fichier backend: .\api\data\Repositories\QuestionnaireRepo\IQuestionnaireRepository.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.Collections.Generic;
using System.Threading.Tasks;
using api.data.Entities;

namespace api.data.Repositories.QuestionnaireRepo
{
    public interface IQuestionnaireRepository : IBaseRepository<Questionnaire>
    {
        Task<Questionnaire?> GetWithQuestions(int id);
        Task<IList<Questionnaire>> GetByCompany(int companyId);
    }
}
