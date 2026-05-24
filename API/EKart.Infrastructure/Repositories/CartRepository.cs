using EKart.Domain.Entities;
using EKart.Domain.Interfaces.Repositories;
using EKart.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EKart.Infrastructure.Repositories;

public class CartRepository : ICartRepository
{
    private readonly EkartDbContext _context;

    public CartRepository(EkartDbContext context)
    {
        _context = context;
    }

    public async Task<Cart?> GetCartWithItemsAsync(int userId)
        => await _context.Carts
            .Include(c => c.Cartitems)
                .ThenInclude(ci => ci.Product)
            .FirstOrDefaultAsync(c => c.Userid == userId);

    public async Task<Cart> GetOrCreateCartAsync(int userId)
    {
        var cart = await _context.Carts.FirstOrDefaultAsync(c => c.Userid == userId);
        if (cart == null)
        {
            cart = new Cart { Userid = userId };
            await _context.Carts.AddAsync(cart);
            // Caller must SaveChanges to get the Id
        }
        return cart;
    }

    public async Task<Cartitem?> GetCartItemAsync(int cartId, int productId)
        => await _context.Cartitems
            .FirstOrDefaultAsync(ci => ci.Cartid == cartId && ci.Productid == productId);

    public async Task AddCartItemAsync(Cartitem item)
        => await _context.Cartitems.AddAsync(item);

    public Task UpdateCartItemAsync(Cartitem item)
    {
        _context.Cartitems.Update(item);
        return Task.CompletedTask;
    }

    public Task RemoveCartItemAsync(Cartitem item)
    {
        _context.Cartitems.Remove(item);
        return Task.CompletedTask;
    }

    public Task ClearCartItemsAsync(IEnumerable<Cartitem> items)
    {
        _context.Cartitems.RemoveRange(items);
        return Task.CompletedTask;
    }
}
