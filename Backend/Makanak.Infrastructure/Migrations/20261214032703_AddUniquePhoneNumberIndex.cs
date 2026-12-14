using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Makanak.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddUniquePhoneNumberIndex : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                """
                UPDATE [dbo].[AspNetUsers]
                SET [PhoneNumber] = NULL
                WHERE [PhoneNumber] IS NOT NULL
                  AND LTRIM(RTRIM([PhoneNumber])) = '';

                ;WITH [PhoneNumbersToNormalize] AS
                (
                    SELECT
                        [Id],
                        [PhoneNumber],
                        LTRIM(RTRIM([PhoneNumber])) AS [TrimmedPhoneNumber]
                    FROM [dbo].[AspNetUsers]
                    WHERE [PhoneNumber] IS NOT NULL
                )
                UPDATE [Users]
                SET [PhoneNumber] = CASE
                    WHEN [PhoneNumbersToNormalize].[TrimmedPhoneNumber] LIKE '01[0125]%'
                     AND LEN([PhoneNumbersToNormalize].[TrimmedPhoneNumber]) = 11
                     AND [PhoneNumbersToNormalize].[TrimmedPhoneNumber] NOT LIKE '%[^0-9]%'
                        THEN '+20' + SUBSTRING([PhoneNumbersToNormalize].[TrimmedPhoneNumber], 2, 10)
                    WHEN [PhoneNumbersToNormalize].[TrimmedPhoneNumber] LIKE '201[0125]%'
                     AND LEN([PhoneNumbersToNormalize].[TrimmedPhoneNumber]) = 12
                     AND [PhoneNumbersToNormalize].[TrimmedPhoneNumber] NOT LIKE '%[^0-9]%'
                        THEN '+' + [PhoneNumbersToNormalize].[TrimmedPhoneNumber]
                    WHEN [PhoneNumbersToNormalize].[TrimmedPhoneNumber] LIKE '00201[0125]%'
                     AND LEN([PhoneNumbersToNormalize].[TrimmedPhoneNumber]) = 14
                     AND [PhoneNumbersToNormalize].[TrimmedPhoneNumber] NOT LIKE '%[^0-9]%'
                        THEN '+' + SUBSTRING([PhoneNumbersToNormalize].[TrimmedPhoneNumber], 3, 12)
                    ELSE [PhoneNumbersToNormalize].[PhoneNumber]
                END
                FROM [dbo].[AspNetUsers] AS [Users]
                INNER JOIN [PhoneNumbersToNormalize]
                    ON [PhoneNumbersToNormalize].[Id] = [Users].[Id];

                ;WITH [RankedPhoneNumbers] AS
                (
                    SELECT
                        [Id],
                        ROW_NUMBER() OVER (PARTITION BY [PhoneNumber] ORDER BY [Id]) AS [RowNumber]
                    FROM [dbo].[AspNetUsers]
                    WHERE [PhoneNumber] IS NOT NULL
                )
                UPDATE [Users]
                SET [PhoneNumber] = NULL
                FROM [dbo].[AspNetUsers] AS [Users]
                INNER JOIN [RankedPhoneNumbers]
                    ON [RankedPhoneNumbers].[Id] = [Users].[Id]
                WHERE [RankedPhoneNumbers].[RowNumber] > 1;
                """);

            migrationBuilder.CreateIndex(
                name: "IX_AspNetUsers_PhoneNumber",
                table: "AspNetUsers",
                column: "PhoneNumber",
                unique: true,
                filter: "[PhoneNumber] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_AspNetUsers_PhoneNumber",
                table: "AspNetUsers");
        }
    }
}
