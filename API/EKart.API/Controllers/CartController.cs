using EKart.Application.DTOs.Cart;
using EKart.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EKart.Web.Controllers;

[Authorize]
[Route("api/[controller]")]
[ApiController]
public class CartController : ApiControllerBase
{
    private readonly ICartService _cartService;

    public CartController(ICartService cartService)
    {
        _cartService = cartService;
    }

    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCart()
    {
        var data = await _cartService.GetCartAsync(GetUserId());
        return Ok(data);
    }

    [HttpPost("add")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> AddToCart([FromBody] AddToCartDto dto)
    {
        await _cartService.AddToCartAsync(GetUserId(), dto);
        return Ok(new { message = "Product added to cart successfully." });
    }

    [HttpPut]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> UpdateCart([FromBody] AddToCartDto dto)
    {
        await _cartService.UpdateCartItemAsync(GetUserId(), dto.ProductId, dto.Quantity);
        return Ok(new { message = "Cart updated successfully." });
    }

    [HttpDelete("{productId:int}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> RemoveFromCart(int productId)
    {
        await _cartService.RemoveFromCartAsync(GetUserId(), productId);
        return Ok(new { message = "Product removed from cart." });
    }
}
