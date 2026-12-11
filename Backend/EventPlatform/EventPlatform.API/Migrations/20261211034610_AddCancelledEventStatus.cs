using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EventPlatform.API.Migrations
{
    /// <inheritdoc />
    public partial class AddCancelledEventStatus : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Events_Status",
                table: "Events");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Events_Status",
                table: "Events",
                sql: "[Status] IN ('Draft', 'Published', 'Closed', 'Cancelled')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_Events_Status",
                table: "Events");

            migrationBuilder.AddCheckConstraint(
                name: "CK_Events_Status",
                table: "Events",
                sql: "[Status] IN ('Draft', 'Published', 'Closed')");
        }
    }
}
