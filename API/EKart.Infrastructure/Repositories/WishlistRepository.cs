using EKart.Domain.Entities;
using EKart.Domain.Interfaces.Repositories;
using EKart.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace EKart.Infrastructure.Repositories;

public class WishlistRepository : IWishlistRepository
{
    private readonly EkartDbContext _context;

    public WishlistRepository(EkartDbContext context)
    {
        _context = context;
    }

    public async Task<Wishlist?> GetWishlistWithItemsAsync(int userId)
        => await _context.Wishlists
            .Include(w => w.Wishlistitems)
                .ThenInclude(wi => wi.Product)
            .FirstOrDefaultAsync(w => w.Userid == userId);

    public async Task<Wishlist> GetOrCreateWishlistAsync(int userId)
    {
        var wishlist = await _context.Wishlists.FirstOrDefaultAsync(w => w.Userid == userId);
        if (wishlist == null)
        {
            wishlist = new Wishlist { Userid = userId };
            await _context.Wishlists.AddAsync(wishlist);
        }
        return wishlist;
    }

    public async Task<WishlistItem?> GetWishlistItemAsync(int wishlistId, int productId)
        => await _context.Wishlistitems
            .FirstOrDefaultAsync(wi => wi.Wishlistid == wishlistId && wi.Productid == productId);

    public async Task AddWishlistItemAsync(WishlistItem item)
        => await _context.Wishlistitems.AddAsync(item);

    public Task RemoveWishlistItemAsync(WishlistItem item)
    {
        _context.Wishlistitems.Remove(item);
        return Task.CompletedTask;
    }
}
