using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CRMDental.Migrations
{
    /// <inheritdoc />
    public partial class AddIsCalledToAppointmentRequest : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsCalled",
                table: "AppointmentRequests",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsCalled",
                table: "AppointmentRequests");
        }
    }
}
