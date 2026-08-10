using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CRMDental.Migrations
{
    /// <inheritdoc />
    public partial class AddUpdatedAtToActivities : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "PatientProcedures",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "PatientNotes",
                type: "datetime(6)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "PatientProcedures");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "PatientNotes");
        }
    }
}
