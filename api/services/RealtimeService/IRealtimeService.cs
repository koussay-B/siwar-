// Fichier backend: .\api\services\RealtimeService\IRealtimeService.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

namespace api.services.RealtimeService
{
    public interface IRealtimeService
    {
        Task BroadcastDataChangedAsync(
            string area,
            string action,
            int? companyId = null,
            int? campaignId = null,
            int? userId = null);
    }
}
