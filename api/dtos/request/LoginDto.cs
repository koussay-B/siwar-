// Fichier backend: .\api\dtos\request\LoginDto.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.ComponentModel.DataAnnotations;

namespace api.dtos.request;

// DTO = Data Transfer Object.
// C'est un petit objet utilise pour recevoir les donnees envoyees par le client.
// Ici, il represente le body JSON de POST /api/auth/login.
public class LoginDto
{
    // [Required] demande a ASP.NET de refuser la requete si Username est absent.
    [Required]
    public required string Username { get; set; }

    // Le mot de passe est aussi obligatoire pour tenter la connexion.
    [Required]
    public required string Password { get; set; }
}
