using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Makanak.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddOfferViewingScheduleAndHandoff : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "HasFlexibleSchedule",
                table: "Offers",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "OwnerContactInfo",
                table: "Offers",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OwnerHandoffNote",
                table: "Offers",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OwnerViewingSchedule",
                table: "Offers",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "HasFlexibleSchedule",
                table: "Offers");

            migrationBuilder.DropColumn(
                name: "OwnerContactInfo",
                table: "Offers");

            migrationBuilder.DropColumn(
                name: "OwnerHandoffNote",
                table: "Offers");

            migrationBuilder.DropColumn(
                name: "OwnerViewingSchedule",
                table: "Offers");
        }
    }
}
