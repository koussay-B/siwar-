using api.SignalR;
using Microsoft.AspNetCore.SignalR;

namespace api.services.RealtimeService
{
    public class RealtimeService(IHubContext<PresenceHub> hubContext) : IRealtimeService
    {
        private readonly IHubContext<PresenceHub> _hubContext = hubContext;

        public Task BroadcastDataChangedAsync(
            string area,
            string action,
            int? companyId = null,
            int? campaignId = null,
            int? userId = null)
        {
            return _hubContext.Clients.All.SendAsync("DataChanged", new
            {
                area,
                action,
                companyId,
                campaignId,
                userId,
                at = DateTime.UtcNow,
            });
        }
    }
}
