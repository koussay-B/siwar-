// Fichier backend: .\api\data\Repositories\NotificationRepo\INotificationRepository.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using api.data.Entities;

namespace api.data.Repositories.NotificationRepo
{
    public interface INotificationRepository : IBaseRepository<Notification>
    {
        Task<IList<Notification>> GetByUserId(int userId);
        Task MarkAllReadByUserId(int userId);
    }
}