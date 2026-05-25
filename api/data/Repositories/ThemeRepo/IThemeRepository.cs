// Fichier backend: .\api\data\Repositories\ThemeRepo\IThemeRepository.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.Collections.Generic;
using System.Threading.Tasks;
using api.data.Entities;

namespace api.data.Repositories.ThemeRepo
{
    public interface IThemeRepository : IBaseRepository<Theme>
    {
        Task<IList<Theme>> GetRootThemes(int companyId);
        Task<IList<Theme>> GetAllRootThemes();
        Task<IList<Theme>> GetChildren(int parentId);
    }
}
