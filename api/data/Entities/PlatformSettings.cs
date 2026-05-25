// Fichier backend: .\api\data\Entities\PlatformSettings.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

namespace api.data.Entities
{
    public class PlatformSettings
    {
        public int Id { get; set; }

        // General
        public string PlatformName { get; set; } = "EVALO.me";
        public string Lang { get; set; } = "FR";
        public bool Maintenance { get; set; } = false;

        // Registration
        public bool PublicRegistration { get; set; } = false;
        public bool EmailVerification { get; set; } = true;
        public string DefaultRole { get; set; } = "Candidat";
        public int MaxAttempts { get; set; } = 1;

        // Security
        public string SessionTimeout { get; set; } = "1h";
        public string JwtExpiry { get; set; } = "7d";
        public bool ForceHttps { get; set; } = true;
        public bool AllowTabSwitch { get; set; } = false;

        // Notifications
        public bool InviteEmails { get; set; } = true;
        public bool ResultEmails { get; set; } = true;
        public bool ReminderEmails { get; set; } = false;
        public bool AdminDigest { get; set; } = true;

        public DateTime UpdatedAt { get; set; }
    }
}
