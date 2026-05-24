using EKart.Application.DTOs.Cart;

namespace EKart.Application.Interfaces;

public interface ICartService
{
    Task<CartDto> GetCartAsync(int userId);
    Task AddToCartAsync(int userId, AddToCartDto dto);
    Task UpdateCartItemAsync(int userId, int productId, int quantity);
    Task RemoveFromCartAsync(int userId, int productId);
}
