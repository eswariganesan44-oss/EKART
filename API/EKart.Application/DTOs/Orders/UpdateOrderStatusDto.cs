namespace EKart.Application.DTOs.Orders;

/// <summary>
/// Request body for PUT /api/Order/admin/{id}/status
/// Valid values: Confirmed, Processing, Shipped, Delivered, Cancelled
/// </summary>
public class UpdateOrderStatusDto
{
    public required string Status { get; set; }
}
