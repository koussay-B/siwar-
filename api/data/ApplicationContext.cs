// Fichier backend: .\api\data\ApplicationContext.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using api.data.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace api.data
{
    // DbContext principal de l'application.
    // Il represente la connexion entre les classes C# et les tables SQL.
    // IdentityDbContext ajoute aussi les tables d'authentification ASP.NET Identity.
    public class ApplicationContext(DbContextOptions<ApplicationContext> options)
        : IdentityDbContext<AppUser, AppRole, int>(options)
    {

        // Chaque DbSet represente une table interrogeable par Entity Framework.
        public DbSet<Notification> Notifications { get; set; } = null!;
        public DbSet<Company> Companies { get; set; } = null!;

        public DbSet<Theme> Themes { get; set; } = null!;
        public DbSet<Question> Questions { get; set; } = null!;
        public DbSet<QuestionChoice> QuestionChoices { get; set; } = null!;
        public DbSet<QuestionPrerequisite> QuestionPrerequisites { get; set; } = null!;
        public DbSet<Questionnaire> Questionnaires { get; set; } = null!;
        public DbSet<QuestionnaireQuestion> QuestionnaireQuestions { get; set; } = null!;
        public DbSet<Campaign> Campaigns { get; set; } = null!;
        public DbSet<CampaignQuestionnaire> CampaignQuestionnaires { get; set; } = null!;
        public DbSet<CampaignCandidate> CampaignCandidates { get; set; } = null!;
        public DbSet<CandidateAttempt> CandidateAttempts { get; set; } = null!;
        public DbSet<AttemptAnswer> AttemptAnswers { get; set; } = null!;
        public DbSet<AttemptReport> AttemptReports { get; set; } = null!;
        public DbSet<Certificate> Certificates { get; set; } = null!;
        public DbSet<AiModel> AiModels { get; set; } = null!;
        public DbSet<PlatformSettings> PlatformSettings { get; set; } = null!;

        protected override void OnModelCreating(ModelBuilder builder)
        {
            // Appelle la configuration de base d'Identity avant d'ajouter nos regles.
            base.OnModelCreating(builder);

            // Force un seul role par utilisateur au niveau base de donnees.
            builder.Entity<IdentityUserRole<int>>(entity =>
            {
                entity.HasKey(ur => new { ur.UserId, ur.RoleId });
                entity.HasIndex(ur => ur.UserId).IsUnique();
            });

            // Relation: une notification appartient a un utilisateur.
            builder.Entity<Notification>()
               .HasOne(n => n.User)
               .WithMany(e => e.Notifications)
               .HasForeignKey(n => n.UserId);

            // Relation: un utilisateur peut appartenir a une entreprise.
            // Si l'entreprise est supprimee, CompanyId devient null.
            builder.Entity<AppUser>()
                .HasOne(u => u.Company)
                .WithMany(c => c.Users)
                .HasForeignKey(u => u.CompanyId)
                .OnDelete(DeleteBehavior.SetNull);

            // Theme parent/enfants: un theme peut contenir des sous-themes.
            builder.Entity<Theme>()
              .HasOne(t => t.Parent)
              .WithMany(t => t.Children)
              .HasForeignKey(t => t.ParentId)
              .OnDelete(DeleteBehavior.Restrict);

            // Une tentative possede au maximum un rapport.
            builder.Entity<AttemptReport>()
              .HasOne(r => r.Attempt)
              .WithOne(a => a.Report)
              .HasForeignKey<AttemptReport>(r => r.AttemptId);

            // Evite d'ajouter deux fois la meme question au meme questionnaire.
            builder.Entity<QuestionnaireQuestion>()
              .HasIndex(q => new { q.QuestionnaireId, q.QuestionId })
              .IsUnique();

            // Evite d'ajouter deux fois le meme questionnaire a la meme campagne.
            builder.Entity<CampaignQuestionnaire>()
              .HasIndex(cq => new { cq.CampaignId, cq.QuestionnaireId })
              .IsUnique();

            builder.Entity<CampaignQuestionnaire>()
              .HasOne(cq => cq.Campaign)
              .WithMany(c => c.CampaignQuestionnaires)
              .HasForeignKey(cq => cq.CampaignId)
              .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<CampaignQuestionnaire>()
              .HasOne(cq => cq.Questionnaire)
              .WithMany(q => q.CampaignQuestionnaires)
              .HasForeignKey(cq => cq.QuestionnaireId)
              .OnDelete(DeleteBehavior.Restrict);

            // Un certificat est unique pour une tentative.
            builder.Entity<Certificate>()
              .HasIndex(c => c.AttemptId)
              .IsUnique();

            builder.Entity<Certificate>()
              .HasIndex(c => c.CertificateCode)
              .IsUnique();

            builder.Entity<Certificate>()
              .HasOne(c => c.Candidate)
              .WithMany()
              .HasForeignKey(c => c.CandidateId)
              .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<Certificate>()
              .HasOne(c => c.Campaign)
              .WithMany()
              .HasForeignKey(c => c.CampaignId)
              .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<Certificate>()
              .HasOne(c => c.Attempt)
              .WithMany()
              .HasForeignKey(c => c.AttemptId)
              .OnDelete(DeleteBehavior.Restrict);

            // Normalise toutes les dates en UTC.
            ConfigureUtcDateTimes(builder);
        }

        // Ajoute des convertisseurs DateTime pour toutes les entites du modele.
        private static void ConfigureUtcDateTimes(ModelBuilder builder)
        {
            var dateTimeConverter = new ValueConverter<DateTime, DateTime>(
                value => NormalizeToUtc(value),
                value => DateTime.SpecifyKind(value, DateTimeKind.Utc));

            var nullableDateTimeConverter = new ValueConverter<DateTime?, DateTime?>(
                value => value.HasValue ? NormalizeToUtc(value.Value) : value,
                value => value.HasValue ? DateTime.SpecifyKind(value.Value, DateTimeKind.Utc) : value);

            foreach (var entityType in builder.Model.GetEntityTypes())
            {
                // On parcourt toutes les proprietes de toutes les entites.
                foreach (var property in entityType.GetProperties())
                {
                    if (property.ClrType == typeof(DateTime))
                        property.SetValueConverter(dateTimeConverter);
                    else if (property.ClrType == typeof(DateTime?))
                        property.SetValueConverter(nullableDateTimeConverter);
                }
            }
        }

        // Convertit une date locale/non specifiee en UTC.
        private static DateTime NormalizeToUtc(DateTime value)
        {
            return value.Kind switch
            {
                DateTimeKind.Utc => value,
                DateTimeKind.Local => value.ToUniversalTime(),
                _ => DateTime.SpecifyKind(value, DateTimeKind.Utc),
            };
        }
    }
}
