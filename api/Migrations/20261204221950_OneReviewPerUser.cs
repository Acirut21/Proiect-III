using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DiyStore.Api.Migrations
{
    /// <inheritdoc />
    public partial class OneReviewPerUser : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {

            migrationBuilder.Sql(@"
                DELETE FROM [Reviews]
                WHERE [Id] NOT IN (SELECT MAX([Id]) FROM [Reviews] GROUP BY [ProductId], [UserId]);");

            migrationBuilder.CreateIndex(
                name: "IX_Reviews_ProductId_UserId",
                table: "Reviews",
                columns: new[] { "ProductId", "UserId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Reviews_ProductId_UserId",
                table: "Reviews");
        }
    }
}
