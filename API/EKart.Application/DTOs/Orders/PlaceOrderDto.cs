using System.ComponentModel.DataAnnotations;

namespace EKart.Application.DTOs.Orders;

/// <summary>Request body for placing an order.</summary>
public class PlaceOrderDto
{
    [Required]
    public string Address { get; set; } = null!;

    [Required]
    public string PaymentMethod { get; set; } = null!;
}
