using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace EKart.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class RenameWishlistTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "whishlistitems");

            migrationBuilder.CreateTable(
                name: "wishlistitems",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    wishlistid = table.Column<int>(type: "integer", nullable: true),
                    productid = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("wishlistitems_pkey", x => x.id);
                    table.ForeignKey(
                        name: "wishlistitems_productid_fkey",
                        column: x => x.productid,
                        principalTable: "products",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "wishlistitems_wishlistid_fkey",
                        column: x => x.wishlistid,
                        principalTable: "wishlist",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_wishlistitems_productid",
                table: "wishlistitems",
                column: "productid");

            migrationBuilder.CreateIndex(
                name: "IX_wishlistitems_wishlistid",
                table: "wishlistitems",
                column: "wishlistid");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "wishlistitems");

            migrationBuilder.CreateTable(
                name: "whishlistitems",
                columns: table => new
                {
                    id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    productid = table.Column<int>(type: "integer", nullable: true),
                    whishlistid = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("whishlistitems_pkey", x => x.id);
                    table.ForeignKey(
                        name: "whishlistitems_productid_fkey",
                        column: x => x.productid,
                        principalTable: "products",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "whishlistitems_whishlistid_fkey",
                        column: x => x.whishlistid,
                        principalTable: "wishlist",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_whishlistitems_productid",
                table: "whishlistitems",
                column: "productid");

            migrationBuilder.CreateIndex(
                name: "IX_whishlistitems_whishlistid",
                table: "whishlistitems",
                column: "whishlistid");
        }
    }
}
