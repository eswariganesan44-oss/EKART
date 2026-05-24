namespace EKart.Application.DTOs.Orders;

/// <summary>Full order response returned to the client.</summary>
public class OrderResponseDto
{
    public int Id { get; set; }
    public decimal TotalAmount { get; set; }
    public string? Status { get; set; } = string.Empty;
    public int UserId { get; set; }
    public DateTime CreatedAt { get; set; }
    public string? PaymentMethod { get; set; } = string.Empty;
    public string? Address { get; set; } = string.Empty;
    public List<OrderItemDto> OrderItems { get; set; } = new List<OrderItemDto>();
}
