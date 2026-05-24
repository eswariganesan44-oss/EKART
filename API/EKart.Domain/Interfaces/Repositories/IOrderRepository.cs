using EKart.Domain.Entities;

namespace EKart.Domain.Interfaces.Repositories;

/// <summary>
/// Specialized repository for Order queries.
/// </summary>
public interface IOrderRepository
{
    Task<IEnumerable<Order>> GetUserOrdersAsync(int userId);
    Task<IEnumerable<Order>> GetAllOrdersAsync();          // Admin: all orders
    Task<Order> AddOrderAsync(Order order);
    Task<Order?> GetOrderWithItemsAsync(int orderId);
    Task AddOrderItemAsync(Orderitem item);
    Task AddPaymentAsync(Payment payment);
    Task<bool> UpdateOrderStatusAsync(int orderId, string status); // Admin: change status
}
