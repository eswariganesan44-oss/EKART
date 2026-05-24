using EKart.Domain.Entities;

namespace EKart.Domain.Interfaces.Repositories;

/// <summary>
/// Specialized repository for Wishlist queries.
/// </summary>
public interface IWishlistRepository
{
    Task<Wishlist?> GetWishlistWithItemsAsync(int userId);
    Task<Wishlist> GetOrCreateWishlistAsync(int userId);
    Task<WishlistItem?> GetWishlistItemAsync(int wishlistId, int productId);
    Task AddWishlistItemAsync(WishlistItem item);
    Task RemoveWishlistItemAsync(WishlistItem item);
}
