namespace EKart.Application.DTOs.Wishlist;

public class WishlistDto
{
    public int WishlistId { get; set; }
    public List<WishlistItemDto> Items { get; set; } = new List<WishlistItemDto>();
}
