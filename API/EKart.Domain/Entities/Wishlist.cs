using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace EKart.Domain.Entities;

[Table("wishlist")]
[Index("Userid", Name = "wishlist_userid_key", IsUnique = true)]
public partial class Wishlist
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Column("userid")]
    public int? Userid { get; set; }

    [ForeignKey("Userid")]
    [InverseProperty("Wishlist")]
    public virtual User? User { get; set; }

    [InverseProperty("Wishlist")]
    public virtual ICollection<WishlistItem> Wishlistitems { get; set; } = new List<WishlistItem>();
}
