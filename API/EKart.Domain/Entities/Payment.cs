using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EKart.Domain.Entities;

[Table("payments")]
public partial class Payment
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Column("orderid")]
    public int? Orderid { get; set; }

    [Column("paymentmethod")]
    [StringLength(20)]
    public string? Paymentmethod { get; set; }

    [Column("paymentstatus")]
    [StringLength(50)]
    public string? Paymentstatus { get; set; }

    [Column("transactionid")]
    [StringLength(150)]
    public string? Transactionid { get; set; }

    [Column("paidat", TypeName = "timestamp without time zone")]
    public DateTime? Paidat { get; set; }

    [ForeignKey("Orderid")]
    [InverseProperty("Payments")]
    public virtual Order? Order { get; set; }
}
