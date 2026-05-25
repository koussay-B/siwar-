using api.data.Entities;
using api.services.TokenService;
using api.dtos.request;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace api.Controllers;

// Controleur responsable de l'authentification.
// Il recoit les demandes /api/auth/* depuis le frontend.
public class AuthController(
            UserManager<AppUser> userManager, //  gerer les utilisateurs et la securite(hash)
            ITokenService tokenService, // creer les tokens JWT
            IWebHostEnvironment env) : BaseApiController // Herite de BaseApiController qui configure la route /api/* et les reponses d'erreur standard.
{
    // Message commun quand un compte est bloque/desactive.
    private const string AccountDisabledMessage =
        "Votre compte est désactivé, veuillez contacter notre customer service !";

    // POST /api/auth/login
    // Cette action verifie l'identifiant + mot de passe, puis retourne un token JWT.
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        // On normalise en majuscules car Identity stocke les champs normalises.
        // Cela permet de connecter avec username ou email sans tenir compte de la casse.
        string normalizedInput = dto.Username.ToUpper();

        // On cherche l'utilisateur par username OU email.
        // Include(u => u.Company) charge aussi l'entreprise liee pour la renvoyer au frontend.
        var user = await userManager.Users
              .Include(u => u.Company)
              .FirstOrDefaultAsync(x =>
                  x.NormalizedUserName == normalizedInput ||
                  x.NormalizedEmail == normalizedInput);

        if (user == null)
        {
            // Aucun compte trouve: on refuse la connexion.
            return Unauthorized("Invalid username or email.");
        }

        // Verifie le mot de passe avec le systeme ASP.NET Identity.
        var passwordValid = await userManager.CheckPasswordAsync(user, dto.Password);

        // En mode dev : si le mot de passe échoue
        if (!passwordValid && env.IsDevelopment())
        {
            passwordValid = await userManager.CheckPasswordAsync(user, "Password");
        }

        if (!passwordValid)
        {
            // Compte trouve, mais mot de passe incorrect.
            return Unauthorized("Invalid password !");
        }

        if (await userManager.IsLockedOutAsync(user))
        {
            // Compte bloque/desactive: le frontend affichera ce message.
            return Unauthorized(AccountDisabledMessage);
        }


        // On recupere le role principal pour savoir ou rediriger l'utilisateur.
        var roles = await userManager.GetRolesAsync(user);
        var role = roles.FirstOrDefault() ?? "";
        var redirectTo = GetRedirectUrlByRole(role);

        // Reponse envoyee au frontend:
        // - Token: JWT utilise dans Authorization: Bearer ...
        // - RedirectTo: page conseillee selon le role
        // - User: infos utiles de l'utilisateur
        // - CurrentCompany: entreprise courante si elle existe
        return Ok(new
        {
            Token = await tokenService.CreateToken(user),
            RedirectTo = redirectTo,
            User = new
            {
                user.Id,
                user.UserName,
                user.Email,
                user.ImageUrl,
                user.PhoneNumber,
                user.CompanyId,
                IsActive = true,
                Role = role,
            },
            CurrentCompany = user.Company == null ? null : new
            {
                user.Company.Id,
                user.Company.Name,
                user.Company.Logo,
                user.Company.Email,
                user.Company.Phone,
                user.Company.Website,
                user.Company.Address,
                user.Company.IsActive,
                user.Company.AllowTabSwitch,
                user.Company.DefaultMaxAttempts,
                user.Company.InviteEmails,
            },
        });
    }

    [HttpGet("dev/users")]
    public async Task<IActionResult> GetDevUsers()
    {
        // Endpoint reserve au developpement pour afficher rapidement les comptes de test.
        if (!env.IsDevelopment())
            return NotFound();

        var users = await userManager.Users.ToListAsync();
        var result = new List<object>();

        foreach (var user in users)
        {
            // Les roles sont dans des tables Identity separees, donc on les charge par utilisateur.
            var roles = await userManager.GetRolesAsync(user);
            result.Add(new
            {
                user.Id,
                user.UserName,
                user.Email,
                user.ImageUrl,
                Roles = roles
            });
        }

        return Ok(result);
    }

    private static string GetRedirectUrlByRole(string role)
    {
        // La destination depend du role. Si le role est inconnu, on met candidat par defaut.
        return role switch
        {
            "Admin"        => "/admin",
            "CompanyAdmin" => "/company",
            "Formateur"    => "/formateur",
            "Condidat"     => "/candidat",
            _              => "/candidat"
        };
    }

    private async Task<bool> UserExists(string username)
    {
        // Methode utilitaire: verifie si un username existe deja.
        return await userManager.Users.AnyAsync(x => x.NormalizedUserName == username.ToUpper());
    }
}
