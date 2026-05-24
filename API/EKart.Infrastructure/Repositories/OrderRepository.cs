using EKart.Domain.Entities;
using EKart.Domain.Interfaces.Repositories;
using EKart.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EKart.Infrastructure.Repositories;

public class OrderRepository : IOrderRepository
{
    private readonly EkartDbContext _context;

    public OrderRepository(EkartDbContext context)
    {
        _context = context;
    }

    // Customer: get their own orders
    public async Task<IEnumerable<Order>> GetUserOrdersAsync(int userId)
        => await _context.Orders
            .Where(o => o.Userid == userId)
            .Include(o => o.Orderitems)
                .ThenInclude(oi => oi.Product)
            .Include(o => o.Payments)
            .OrderByDescending(o => o.Createdat)
            .ToListAsync();

    // Fix 2 — Admin: get ALL orders (all users)
    public async Task<IEnumerable<Order>> GetAllOrdersAsync()
        => await _context.Orders
            .Include(o => o.User)
            .Include(o => o.Orderitems)
                .ThenInclude(oi => oi.Product)
            .Include(o => o.Payments)
            .OrderByDescending(o => o.Createdat)
            .ToListAsync();

    public async Task<Order> AddOrderAsync(Order order)
    {
        await _context.Orders.AddAsync(order);
        return order;
    }

    public async Task<Order?> GetOrderWithItemsAsync(int orderId)
        => await _context.Orders
            .Include(o => o.Orderitems)
                .ThenInclude(oi => oi.Product)
            .Include(o => o.Payments)
            .FirstOrDefaultAsync(o => o.Id == orderId);

    public async Task AddOrderItemAsync(Orderitem item)
        => await _context.Orderitems.AddAsync(item);

    public async Task AddPaymentAsync(Payment payment)
        => await _context.Payments.AddAsync(payment);

    // Fix 2 — Admin: update order status
    public async Task<bool> UpdateOrderStatusAsync(int orderId, string status)
    {
        var rowsAffected = await _context.Orders
            .Where(o => o.Id == orderId)
            .ExecuteUpdateAsync(s => s.SetProperty(o => o.Status, status));

        return rowsAffected > 0;
    }
}
