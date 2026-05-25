// Fichier backend: .\api\data\Entities\UserRole.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

namespace api.data.Entities
{
    public enum UserRole
    {
        Admin, // Admin for the hole application
        CompanyAdmin, // Admin for a company
        Formateur, // Formateur for a company
        Condidat // Condidat for a company
    }
}