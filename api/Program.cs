// Fichier backend: .\api\Program.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.Text.Json.Serialization;
using api.data;
using api.data.Entities;
using api.Exceptions;
using api.Extensions;
using api.SignalR;
using api.services;
using api.services.EmailService;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;

// Program.cs est le point d'entree du backend.
// Il configure les services, le pipeline HTTP, les routes, SignalR et la base.

// Active un comportement compatible avec certaines dates PostgreSQL/Npgsql.
AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);

// builder sert a enregistrer les services avant de demarrer l'application.
var builder = WebApplication.CreateBuilder(args);

// Configuration des services.

// SignalR permet les notifications temps reel entre backend et frontend.
builder.Services.AddSignalR();

// CORS autorise le frontend local a appeler cette API.
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowClient", policy =>
    {
        // On autorise les methodes/headers courants et les cookies/credentials.
        policy.AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials()
              .WithOrigins("http://localhost:5500", "http://localhost:5259", "http://localhost:4200", "http://localhost:5173")
              .WithExposedHeaders(
                  // Ces headers sont lus par le frontend pour gerer la pagination.
                  "X-Pagination-Total-Count",
                  "X-Pagination-Page",
                  "X-Pagination-Page-Size",
                  "X-Pagination-Total-Pages",
                  "X-Pagination-Has-Next",
                  "X-Pagination-Has-Previous"
              );
    });
});

// Ajoute les controllers et configure la serialisation JSON.
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        // Evite les boucles infinies quand deux entites se referencent.
        options.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
        // Les proprietes C# PascalCase deviennent camelCase en JSON.
        options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
        // Les enums sont envoyes comme texte au lieu de nombres.
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });

// Methodes d'extension: elles gardent Program.cs plus lisible.
builder.Services.AddApplicationServices(builder.Configuration);
builder.Services.AddIdentityServices(builder.Configuration);

// Services techniques utilises par certains controllers/services.
builder.Services.AddHttpClient();
builder.Services.AddAuthorization();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddOpenApi(); // Documentation OpenAPI.
builder.Services.AddHostedService<CampaignCleanupService>();
builder.Services.AddScoped<api.services.EmailService.IEmailService, api.services.EmailService.EmailService>();

// A partir d'ici, les services sont construits.
var app = builder.Build();

// Correctif de compatibilite base de donnees:
// certaines bases existantes n'ont pas encore la colonne Companies.InviteEmails.
// Sans cette colonne, le login echoue quand AuthController charge user.Company.
using (var migrationScope = app.Services.CreateScope())
{
    var db = migrationScope.ServiceProvider.GetRequiredService<ApplicationContext>();
    await db.Database.ExecuteSqlRawAsync(@"
        ALTER TABLE ""Companies""
            ADD COLUMN IF NOT EXISTS ""InviteEmails"" boolean NOT NULL DEFAULT true;
    ");
}

// Pipeline HTTP: l'ordre est important.
app.UseCors("AllowClient");

// Middleware global qui transforme les exceptions en reponses API propres.
app.UseMiddleware<ExceptionMiddleware>();

app.UseHttpsRedirection();

// Authentication lit le token JWT et construit context.User.
app.UseAuthentication();

// Middleware metier: bloque les comptes desactives meme si leur token existe encore.
app.Use(async (context, next) =>
{
    if (context.User.Identity?.IsAuthenticated == true)
    {
        var userManager = context.RequestServices.GetRequiredService<UserManager<AppUser>>();
        var user = await userManager.GetUserAsync(context.User);

        if (user == null || await userManager.IsLockedOutAsync(user))
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            await context.Response.WriteAsync("Votre compte est désactivé, veuillez contacter notre customer service !");
            return;
        }
    }

    await next();
});

app.UseAuthorization();

// Sert les fichiers statiques du frontend publie si necessaire.
app.UseDefaultFiles();
app.UseStaticFiles();

// Active les routes des controllers.
app.MapControllers();

// Route du hub SignalR utilise par le frontend.
app.MapHub<PresenceHub>("hubs/presence");

// Documentation API disponible seulement en developpement.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

// Si une URL commence par /api mais ne correspond a aucun controller.
app.MapFallback("/api/{**path}", () =>
    Results.NotFound(new { message = "API endpoint not found." }));

// Fallback SPA: laisse Vue Router gerer les routes frontend.
app.MapFallbackToController("Index", "Fallback");

// Initialisation base de donnees.

// Scope temporaire pour recuperer les services scoped au demarrage.
using var scope = app.Services.CreateScope();
var services = scope.ServiceProvider;

try
{
    // Services necessaires pour migrations + seed.
    var context = services.GetRequiredService<ApplicationContext>();
    var userManager = services.GetRequiredService<UserManager<AppUser>>();
    var roleManager = services.GetRequiredService<RoleManager<AppRole>>();

    // Applique automatiquement les migrations non appliquees.
    await context.Database.MigrateAsync();

    // Cree les roles, utilisateurs et donnees initiales si besoin.
    await SeedData.SaveSeedData(userManager, roleManager, context);
}
catch (Exception ex)
{
    // On log l'erreur de demarrage base sans cacher les details au developpeur.
    var logger = services.GetRequiredService<ILogger<Program>>();
    logger.LogError(ex, "An error occurred during migration/seeding");
}

// Demarre l'application et ecoute les requetes HTTP.
app.Run();
