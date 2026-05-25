// Fichier backend: .\api\Controllers\FallbackController.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;

namespace api.Controllers
{
    public class FallbackController : Controller
    {
        public ActionResult Index()
        {
            var indexPath = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "index.html");

            if (!System.IO.File.Exists(indexPath))
                return NotFound("Frontend build not found. Run the client build to generate wwwroot/index.html.");

            return PhysicalFile(indexPath, "text/html");
        }
    }
}
