using EKart.Application.DTOs.Wishlist;
using EKart.Application.Interfaces;
using EKart.Domain.Entities;
using EKart.Domain.Exceptions;
using EKart.Domain.Interfaces;

namespace EKart.Application.Services;

public class WishlistService : IWishlistService
{
    private readonly IUnitOfWork _uow;

    public WishlistService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<WishlistDto> GetWishlistAsync(int userId)
    {
        var wishlist = await _uow.Wishlists.GetWishlistWithItemsAsync(userId);

        if (wishlist == null)
            return new WishlistDto { WishlistId = 0, Items = new List<WishlistItemDto>() };

        return new WishlistDto
        {
            WishlistId = wishlist.Id,
            Items = wishlist.Wishlistitems.Select(wi => new WishlistItemDto
            {
                ProductId   = wi.Productid ?? 0,
                ProductName = wi.Product?.Name,
                Price       = wi.Product?.Price ?? 0,
                ImageUrl    = wi.Product?.Imageurl
            }).ToList()
        };
    }

    public async Task AddToWishlistAsync(int userId, AddToWishlistDto dto)
    {
        // Validate product exists
        var product = await _uow.Products.GetByIdAsync(dto.ProductId)
            ?? throw new NotFoundException("Product", dto.ProductId);

        var wishlist = await _uow.Wishlists.GetOrCreateWishlistAsync(userId);

        if (wishlist.Id == 0)
            await _uow.SaveChangesAsync(); // persist wishlist to get Id

        var existing = await _uow.Wishlists.GetWishlistItemAsync(wishlist.Id, dto.ProductId);
        if (existing != null) return; // already in wishlist, idempotent

        await _uow.Wishlists.AddWishlistItemAsync(new WishlistItem
        {
            Wishlistid = wishlist.Id,
            Productid  = dto.ProductId
        });

        await _uow.SaveChangesAsync();
    }

    public async Task RemoveFromWishlistAsync(int userId, int productId)
    {
        var wishlist = await _uow.Wishlists.GetWishlistWithItemsAsync(userId);
        if (wishlist == null)
            throw new NotFoundException("Wishlist", $"user {userId}");

        var item = await _uow.Wishlists.GetWishlistItemAsync(wishlist.Id, productId);
        if (item == null)
            throw new NotFoundException("Wishlist item", productId);

        await _uow.Wishlists.RemoveWishlistItemAsync(item);
        await _uow.SaveChangesAsync();
    }
}
