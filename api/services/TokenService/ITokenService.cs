// Fichier backend: .\api\services\TokenService\ITokenService.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using api.data.Entities;

namespace api.services.TokenService
{
   public interface ITokenService
	{
        Task<string> CreateToken(AppUser user);
    }

}