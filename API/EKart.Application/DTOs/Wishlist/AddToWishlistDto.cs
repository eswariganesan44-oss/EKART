using System.ComponentModel.DataAnnotations;

namespace EKart.Application.DTOs.Wishlist;

public class AddToWishlistDto
{
    [Required]
    public int ProductId { get; set; }
}
