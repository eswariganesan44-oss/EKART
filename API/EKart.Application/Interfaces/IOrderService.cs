using EKart.Application.DTOs.Orders;

namespace EKart.Application.Interfaces;

public interface IOrderService
{
    Task<OrderResponseDto> PlaceOrderAsync(int userId, PlaceOrderDto dto);
    Task<IEnumerable<OrderResponseDto>> GetUserOrderAsync(int userId);

    // Admin operations
    Task<IEnumerable<OrderResponseDto>> GetAllOrdersAsync();
    Task<bool> UpdateOrderStatusAsync(int orderId, string status);
}
