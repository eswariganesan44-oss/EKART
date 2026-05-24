using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EKart.Domain.Entities;

[Table("wishlistitems")]
public partial class WishlistItem
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Column("wishlistid")]
    public int? Wishlistid { get; set; }

    [Column("productid")]
    public int? Productid { get; set; }

    [ForeignKey("Productid")]
    [InverseProperty("Wishlistitems")]
    public virtual Product? Product { get; set; }

    [ForeignKey("Wishlistid")]
    [InverseProperty("Wishlistitems")]
    public virtual Wishlist? Wishlist { get; set; }
}
