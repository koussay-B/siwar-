// Fichier backend: .\api\dtos\request\RejectCompanyRequestDto.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.ComponentModel.DataAnnotations;

namespace api.DTOs.request
{
    public class RejectCompanyRequestDto
    {
        [Required(ErrorMessage = "Rejection reason is required")]
        [MinLength(5, ErrorMessage = "Rejection reason must be at least 5 characters")]
        public string Reason { get; set; } = string.Empty;
    }
}
