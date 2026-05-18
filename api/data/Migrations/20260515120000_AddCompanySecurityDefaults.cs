using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace api.data.Migrations
{
    [DbContext(typeof(ApplicationContext))]
    [Migration("20260515120000_AddCompanySecurityDefaults")]
    /// <inheritdoc />
    public partial class AddCompanySecurityDefaults : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // ADD COLUMN IF NOT EXISTS — safe on re-run or partial previous apply
            migrationBuilder.Sql(@"
                ALTER TABLE ""Companies""
                    ADD COLUMN IF NOT EXISTS ""AllowTabSwitch""     boolean NOT NULL DEFAULT false;
                ALTER TABLE ""Companies""
                    ADD COLUMN IF NOT EXISTS ""DefaultMaxAttempts"" integer NOT NULL DEFAULT 1;
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                ALTER TABLE ""Companies"" DROP COLUMN IF EXISTS ""AllowTabSwitch"";
                ALTER TABLE ""Companies"" DROP COLUMN IF EXISTS ""DefaultMaxAttempts"";
            ");
        }
    }
}