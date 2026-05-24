using EKart.Application.DTOs.Wishlist;

namespace EKart.Application.Interfaces;

public interface IWishlistService
{
    Task<WishlistDto> GetWishlistAsync(int userId);
    Task AddToWishlistAsync(int userId, AddToWishlistDto dto);
    Task RemoveFromWishlistAsync(int userId, int productId);
}
