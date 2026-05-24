using EKart.Application.DTOs.Cart;
using EKart.Application.Interfaces;
using EKart.Domain.Entities;
using EKart.Domain.Exceptions;
using EKart.Domain.Interfaces;

namespace EKart.Application.Services;

public class CartService : ICartService
{
    private readonly IUnitOfWork _uow;

    public CartService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<CartDto> GetCartAsync(int userId)
    {
        var cart = await _uow.Carts.GetCartWithItemsAsync(userId);

        if (cart == null)
            return new CartDto { CartId = 0, CartItems = new List<CartItemDto>() };

        return MapToCartDto(cart);
    }

    public async Task AddToCartAsync(int userId, AddToCartDto dto)
    {
        // Validate product exists
        var product = await _uow.Products.GetByIdAsync(dto.ProductId)
            ?? throw new NotFoundException("Product", dto.ProductId);

        if (dto.Quantity > product.Stock)
            throw new BusinessRuleException($"Only {product.Stock} item(s) available in stock.");

        var cart = await _uow.Carts.GetOrCreateCartAsync(userId);

        // If the cart was just created, save to get the Id
        if (cart.Id == 0)
            await _uow.SaveChangesAsync();

        var existingItem = await _uow.Carts.GetCartItemAsync(cart.Id, dto.ProductId);

        if (existingItem != null)
        {
            existingItem.Quantity += dto.Quantity;
            await _uow.Carts.UpdateCartItemAsync(existingItem);
        }
        else
        {
            await _uow.Carts.AddCartItemAsync(new Cartitem
            {
                Cartid    = cart.Id,
                Productid = dto.ProductId,
                Quantity  = dto.Quantity
            });
        }

        await _uow.SaveChangesAsync();
    }

    public async Task UpdateCartItemAsync(int userId, int productId, int quantity)
    {
        var product = await _uow.Products.GetByIdAsync(productId)
            ?? throw new NotFoundException("Product", productId);

        if (quantity > product.Stock)
            throw new BusinessRuleException($"Only {product.Stock} item(s) available in stock.");

        var cart = await _uow.Carts.GetOrCreateCartAsync(userId);

        if (cart.Id == 0)
            await _uow.SaveChangesAsync();

        var cartItem = await _uow.Carts.GetCartItemAsync(cart.Id, productId);

        if (cartItem != null)
        {
            if (quantity <= 0)
                await _uow.Carts.RemoveCartItemAsync(cartItem);
            else
            {
                cartItem.Quantity = quantity;
                await _uow.Carts.UpdateCartItemAsync(cartItem);
            }
        }
        else if (quantity > 0)
        {
            await _uow.Carts.AddCartItemAsync(new Cartitem
            {
                Cartid    = cart.Id,
                Productid = productId,
                Quantity  = quantity
            });
        }

        await _uow.SaveChangesAsync();
    }

    public async Task RemoveFromCartAsync(int userId, int productId)
    {
        var cart = await _uow.Carts.GetCartWithItemsAsync(userId);
        if (cart == null) return;

        var item = await _uow.Carts.GetCartItemAsync(cart.Id, productId);
        if (item == null) return;

        await _uow.Carts.RemoveCartItemAsync(item);
        await _uow.SaveChangesAsync();
    }

    // ─── Private Helpers ─────────────────────────────────────────────────────────

    private static CartDto MapToCartDto(Domain.Entities.Cart cart) =>
        new CartDto
        {
            CartId = cart.Id,
            CartItems = cart.Cartitems.Select(ci => new CartItemDto
            {
                ProductId   = (int)ci.Productid!,
                ProductName = ci.Product?.Name,
                Quantity    = ci.Quantity,
                Price       = ci.Product?.Price ?? 0,
                ImageUrl    = ci.Product?.Imageurl
            }).ToList()
        };
}
