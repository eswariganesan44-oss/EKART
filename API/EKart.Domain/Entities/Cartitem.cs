using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EKart.Domain.Entities;

[Table("cartitems")]
public partial class Cartitem
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Column("cartid")]
    public int? Cartid { get; set; }

    [Column("productid")]
    public int? Productid { get; set; }

    [Column("quantity")]
    public int Quantity { get; set; }

    [ForeignKey("Cartid")]
    [InverseProperty("Cartitems")]
    public virtual Cart? Cart { get; set; }

    [ForeignKey("Productid")]
    [InverseProperty("Cartitems")]
    public virtual Product? Product { get; set; }
}
