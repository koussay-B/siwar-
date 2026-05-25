// Fichier backend: .\api\dtos\request\AdminUpdateUserDto.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.ComponentModel.DataAnnotations;

namespace api.DTOs.request
{
    public class AdminUpdateUserDto
    {
        [Required]
        [MinLength(3)]
        public required string UserName { get; set; }

        [Required]
        [EmailAddress]
        public required string Email { get; set; }

        [Required]
        public required string Role { get; set; }

        public bool IsActive { get; set; } = true;
    }
}
