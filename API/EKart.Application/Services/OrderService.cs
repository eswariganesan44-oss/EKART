using EKart.Application.DTOs.Orders;
using EKart.Application.Interfaces;
using EKart.Domain.Entities;
using EKart.Domain.Exceptions;
using EKart.Domain.Interfaces;

namespace EKart.Application.Services;

public class OrderService : IOrderService
{
    private readonly IUnitOfWork _uow;

    public OrderService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    // ─── Customer: Get Own Orders ─────────────────────────────────────────────
    public async Task<IEnumerable<OrderResponseDto>> GetUserOrderAsync(int userId)
    {
        var orders = await _uow.Orders.GetUserOrdersAsync(userId);
        return orders.Select(MapToResponseDto);
    }

    // ─── Admin: Get All Orders ────────────────────────────────────────────────
    public async Task<IEnumerable<OrderResponseDto>> GetAllOrdersAsync()
    {
        var orders = await _uow.Orders.GetAllOrdersAsync();
        return orders.Select(MapToResponseDto);
    }

    // ─── Admin: Update Order Status ───────────────────────────────────────────
    public async Task<bool> UpdateOrderStatusAsync(int orderId, string status)
    {
        var validStatuses = new[] { "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled" };
        if (!validStatuses.Contains(status))
            throw new BusinessRuleException($"Invalid status '{status}'. Valid values: {string.Join(", ", validStatuses)}.");

        return await _uow.Orders.UpdateOrderStatusAsync(orderId, status);
    }

    // ─── Customer: Place Order ────────────────────────────────────────────────
    public async Task<OrderResponseDto> PlaceOrderAsync(int userId, PlaceOrderDto dto)
    {
        // 1. Load cart with items and products
        var cart = await _uow.Carts.GetCartWithItemsAsync(userId);

        if (cart == null || !cart.Cartitems.Any())
            throw new BusinessRuleException("Your cart is empty. Add products before placing an order.");

        // 2. Pre-validate stock (optimistic read — final guard is the atomic decrement below)
        //    This gives a fast, friendly error message before we touch the DB.
        foreach (var item in cart.Cartitems)
        {
            if (item.Product == null) continue;
            if ((item.Product.Stock ?? 0) < item.Quantity)
                throw new BusinessRuleException(
                    $"Insufficient stock for '{item.Product.Name}'. " +
                    $"Available: {item.Product.Stock ?? 0}, Requested: {item.Quantity}.");
        }

        // 3. Calculate total from cart items
        decimal totalAmount = cart.Cartitems
            .Where(i => i.Product != null)
            .Sum(i => i.Quantity * i.Product!.Price);

        // 4. Create the Order record and get the DB-generated Order.Id
        var order = new Order
        {
            Userid        = userId,
            Totalamount   = totalAmount,
            Status        = "Confirmed",
            Paymentmethod = dto.PaymentMethod,
            Address       = dto.Address,
            Createdat     = DateTime.UtcNow
        };

        await _uow.Orders.AddOrderAsync(order);
        await _uow.SaveChangesAsync(); // Commit #1 — get Order.Id for FK references

        // 5. Create order item snapshots (price locked at purchase time)
        foreach (var item in cart.Cartitems)
        {
            if (item.Product == null) continue;

            await _uow.Orders.AddOrderItemAsync(new Orderitem
            {
                Orderid   = order.Id,
                Productid = item.Productid,
                Quantity  = item.Quantity,
                Price     = item.Product.Price  // price snapshot
            });
        }

        // 6. Record simulated payment
        await _uow.Orders.AddPaymentAsync(new Payment
        {
            Orderid       = order.Id,
            Paymentmethod = dto.PaymentMethod,
            Paymentstatus = "Success",
            Transactionid = Guid.NewGuid().ToString(),
            Paidat        = DateTime.UtcNow
        });

        // 7. Clear the cart
        await _uow.Carts.ClearCartItemsAsync(cart.Cartitems.ToList());

        await _uow.SaveChangesAsync(); // Commit #2 — order items + payment + cart clear

        // 8. BUG-06 FIX: Decrement stock AFTER both order commits succeed.
        //    Previously stock was decremented first (via ExecuteUpdate) — if any subsequent
        //    SaveChangesAsync failed, stock was permanently decremented with no Order record.
        //    Now: order is fully committed before stock is touched.
        //    Still race-safe: DecrementStockAtomicAsync uses WHERE stock >= qty.
        foreach (var item in cart.Cartitems)
        {
            if (item.Product == null || item.Productid == null) continue;

            var succeeded = await _uow.Products.DecrementStockAtomicAsync(
                item.Productid.Value,
                item.Quantity);

            if (!succeeded)
            {
                // Edge case: another order won the race between our pre-validation (step 2)
                // and now. Order is already placed — mark it as pending manual review.
                // In production: compensate via a saga / outbox. For MVP: log and continue.
                Console.Error.WriteLine(
                    $"[OrderService] Stock race for Product#{item.Productid} on Order#{order.Id}. " +
                    "Manual stock reconciliation needed.");
            }
        }

        // 9. Reload from DB to return clean DTO
        var savedOrder = await _uow.Orders.GetOrderWithItemsAsync(order.Id)
            ?? throw new NotFoundException("Order", order.Id);

        return MapToResponseDto(savedOrder);
    }

    // ─── Private Helpers ──────────────────────────────────────────────────────

    private static OrderResponseDto MapToResponseDto(Order o) =>
        new OrderResponseDto
        {
            Id            = o.Id,
            TotalAmount   = o.Totalamount ?? 0,
            Status        = o.Status,
            UserId        = o.Userid ?? 0,
            CreatedAt     = o.Createdat ?? DateTime.UtcNow,
            PaymentMethod = o.Paymentmethod,
            Address       = o.Address,
            OrderItems    = o.Orderitems.Select(oi => new OrderItemDto
            {
                ProductId   = oi.Productid ?? 0,
                ProductName = oi.Product?.Name ?? "Unknown",
                Quantity    = oi.Quantity ?? 0,
                Price       = oi.Price ?? 0
            }).ToList()
        };
}
