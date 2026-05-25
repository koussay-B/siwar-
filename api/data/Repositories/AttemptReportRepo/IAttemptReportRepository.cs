// Fichier backend: .\api\data\Repositories\AttemptReportRepo\IAttemptReportRepository.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.Threading.Tasks;
using api.data.Entities;

namespace api.data.Repositories.AttemptReportRepo
{
    public interface IAttemptReportRepository : IBaseRepository<AttemptReport>
    {
        Task<AttemptReport?> GetByAttempt(int attemptId);
    }
}
