// Fichier backend: .\api\data\Repositories\AiModelRepo\IAiModelRepository.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using api.data.Entities;

namespace api.data.Repositories.AiModelRepo
{
    public interface IAiModelRepository : IBaseRepository<AiModel>
    {
        Task<AiModel?> GetDefault();
        Task UnsetAllDefaults();
    }
}
