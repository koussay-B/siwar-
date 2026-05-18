using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace api.data.Migrations
{
    [DbContext(typeof(ApplicationContext))]
    [Migration("20260518120000_AddCompanyInviteEmails")]
    public partial class AddCompanyInviteEmails : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                ALTER TABLE ""Companies""
                    ADD COLUMN IF NOT EXISTS ""InviteEmails"" boolean NOT NULL DEFAULT true;
            ");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                ALTER TABLE ""Companies"" DROP COLUMN IF EXISTS ""InviteEmails"";
            ");
        }
    }
}
