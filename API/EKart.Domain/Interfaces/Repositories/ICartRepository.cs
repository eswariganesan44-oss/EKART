using EKart.Domain.Entities;

namespace EKart.Domain.Interfaces.Repositories;

/// <summary>
/// Specialized repository for Cart and CartItem queries.
/// </summary>
public interface ICartRepository
{
    Task<Cart?> GetCartWithItemsAsync(int userId);
    Task<Cart> GetOrCreateCartAsync(int userId);
    Task<Cartitem?> GetCartItemAsync(int cartId, int productId);
    Task AddCartItemAsync(Cartitem item);
    Task UpdateCartItemAsync(Cartitem item);
    Task RemoveCartItemAsync(Cartitem item);
    Task ClearCartItemsAsync(IEnumerable<Cartitem> items);
}
