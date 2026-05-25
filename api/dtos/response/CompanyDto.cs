// Fichier backend: .\api\dtos\response\CompanyDto.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

namespace api.DTOs.response
{
    public class CompanyDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Logo { get; set; }
        public string? Description { get; set; }
        public string? Address { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? Website { get; set; }
        public string? RequesterName { get; set; }
        public string? RequesterEmail { get; set; }
        public string Status { get; set; } = "Pending";
        public string? RejectionReason { get; set; }
        public DateTime? ReviewedAt { get; set; }
        public int? ReviewedByUserId { get; set; }
        public bool IsActive { get; set; }
        public bool AllowTabSwitch { get; set; }
        public int DefaultMaxAttempts { get; set; }
        public bool InviteEmails { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
