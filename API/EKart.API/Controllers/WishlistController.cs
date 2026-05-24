using EKart.Application.DTOs.Wishlist;
using EKart.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EKart.Web.Controllers;

[Authorize]
[Route("api/[controller]")]
[ApiController]
public class WishlistController : ApiControllerBase
{
    private readonly IWishlistService _wishlistService;

    public WishlistController(IWishlistService wishlistService)
    {
        _wishlistService = wishlistService;
    }

    [HttpGet]
    public async Task<IActionResult> GetWishlist()
    {
        var data = await _wishlistService.GetWishlistAsync(GetUserId());
        return Ok(data);
    }

    [HttpPost]
    public async Task<IActionResult> AddToWishlist([FromBody] AddToWishlistDto dto)
    {
        await _wishlistService.AddToWishlistAsync(GetUserId(), dto);
        return Ok(new { message = "Product added to wishlist successfully" });
    }

    [HttpDelete("{productId}")]
    public async Task<IActionResult> RemoveFromWishlist(int productId)
    {
        await _wishlistService.RemoveFromWishlistAsync(GetUserId(), productId);
        return Ok(new { message = "Product removed from wishlist successfully" });
    }
}
