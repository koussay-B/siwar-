// Fichier backend: .\api\dtos\request\UpdateQuestionnaireDto.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.ComponentModel.DataAnnotations;

namespace api.dtos.request
{
    public class UpdateQuestionnaireDto
    {
        [Required]
        public required string Title { get; set; }

        public string? Description { get; set; }
    }
}
