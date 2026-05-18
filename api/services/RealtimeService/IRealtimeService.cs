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
