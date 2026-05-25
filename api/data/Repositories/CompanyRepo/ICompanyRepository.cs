// Fichier backend: .\api\data\Repositories\CompanyRepo\ICompanyRepository.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using api.data.Entities;
using api.Helper;

namespace api.data.Repositories.CompanyRepo
{
    public interface ICompanyRepository : IBaseRepository<Company>
    {
        Task<PaginatedResult<Company>> GetCompaniesAsync(CompanySearchParams searchParams);
        Task<IReadOnlyList<Company>> GetRequestsAsync(CompanyStatus? status = null);
    }
}
