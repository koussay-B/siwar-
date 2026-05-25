// Fichier backend: .\api\data\Repositories\QuestionRepo\IQuestionRepository.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.Collections.Generic;
using System.Threading.Tasks;
using api.data.Entities;

namespace api.data.Repositories.QuestionRepo
{
    public interface IQuestionRepository : IBaseRepository<Question>
    {
        Task<IList<Question>> GetByTheme(int themeId);
        Task<IList<Question>> GetByCompany(int companyId);
    }
}
