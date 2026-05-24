namespace EKart.Application.DTOs.Cart;

public class CartDto
{
    public int CartId { get; set; }
    public List<CartItemDto> CartItems { get; set; } = new List<CartItemDto>();
}
