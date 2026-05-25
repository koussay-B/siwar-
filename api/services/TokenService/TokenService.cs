// Fichier backend: .\api\services\TokenService\TokenService.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using api.data;
using api.data.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace api.services.TokenService;

// Service responsable de creer les tokens JWT.
// Le controller AuthController l'utilise apres une connexion reussie.
public class TokenService : ITokenService
    {
        private readonly IConfiguration _config;
        private readonly UserManager<AppUser> _userManager;
        private readonly ApplicationContext _db;

        public TokenService(
            IConfiguration config,
            UserManager<AppUser> userManager,
            ApplicationContext db)
        {
            // On garde les dependances injectees par ASP.NET Core.
            _config = config ?? throw new ArgumentNullException(nameof(config));
            _userManager = userManager ?? throw new ArgumentNullException(nameof(userManager));
            _db = db ?? throw new ArgumentNullException(nameof(db));
        }

        // Cree un token signe pour un utilisateur.
        public async Task<string> CreateToken(AppUser user)
        {
            // Protection contre un appel avec user null.
            ArgumentNullException.ThrowIfNull(user, nameof(user));

            // Cle secrete lue depuis appsettings / variables d'environnement.
            var tokenKey = _config["Jwt:Key"] ?? throw new InvalidOperationException("TokenKey is missing in configuration.");
            //if (tokenKey.Length < 64)
            //{
            //    throw new InvalidOperationException("TokenKey must be at least 64 characters long for security.");
            //}

            // SymmetricSecurityKey = meme cle pour signer et verifier le token.
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(tokenKey));
            if (user.UserName == null)
            {
                throw new InvalidOperationException("User must have a valid username.");
            }

            // Claims = informations stockees dans le token.
            // Elles seront relues ensuite via HttpContext.User.
            var claims = new List<Claim>
                {
                    new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                    new Claim(ClaimTypes.Name, user.UserName)
                };

            // Ajoute les roles dans le token pour que [Authorize(Roles = "...")] fonctionne.
            var roles = await _userManager.GetRolesAsync(user);
            claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

            // Algorithme de signature du token.
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha512Signature);

            // Duree de vie configurable depuis PlatformSettings.
            var tokenLifetime = await GetTokenLifetimeAsync();

            // Descriptor = plan de construction du JWT.
            var tokenDescriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(claims),
                Expires = DateTime.UtcNow.Add(tokenLifetime),
                SigningCredentials = creds
            };

            // Cree puis transforme le token en chaine envoyee au frontend.
            var tokenHandler = new JwtSecurityTokenHandler();
            var token = tokenHandler.CreateToken(tokenDescriptor);
            return tokenHandler.WriteToken(token);
        }

        // Lit la duree de vie du JWT depuis les settings plateforme.
        private async Task<TimeSpan> GetTokenLifetimeAsync()
        {
            try
            {
                var settings = await _db.PlatformSettings
                    .AsNoTracking()
                    .FirstOrDefaultAsync(s => s.Id == 1);

                return ParseJwtExpiry(settings?.JwtExpiry) ?? TimeSpan.FromDays(7);
            }
            catch
            {
                // Fallback simple si la base/settings sont indisponibles.
                return TimeSpan.FromDays(7);
            }
        }

        // Convertit une valeur texte simple en duree.
        private static TimeSpan? ParseJwtExpiry(string? value)
        {
            if (string.IsNullOrWhiteSpace(value))
                return null;

            return value.Trim().ToLowerInvariant() switch
            {
                "1d" => TimeSpan.FromDays(1),
                "7d" => TimeSpan.FromDays(7),
                "30d" => TimeSpan.FromDays(30),
                _ => null
            };
        }
    }
