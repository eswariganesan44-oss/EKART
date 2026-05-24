using EKart.Application.DTOs.Orders;
using EKart.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EKart.Web.Controllers;

[Authorize]
[Route("api/[controller]")]
[ApiController]
public class OrderController : ApiControllerBase
{
    private readonly IOrderService _orderService;

    public OrderController(IOrderService orderService)
    {
        _orderService = orderService;
    }

    // ─── Customer Endpoints ───────────────────────────────────────────────────

    /// <summary>GET /api/Order — current user's orders</summary>
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOrders()
    {
        var orders = await _orderService.GetUserOrderAsync(GetUserId());
        return Ok(orders);
    }

    /// <summary>POST /api/Order — place a new order from cart</summary>
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> PlaceOrder([FromBody] PlaceOrderDto dto)
    {
        var order = await _orderService.PlaceOrderAsync(GetUserId(), dto);
        return Ok(order);
        // BusinessRuleException (empty cart / out of stock) → 422 via ExceptionMiddleware
    }

    // ─── Admin Endpoints ──────────────────────────────────────────────────────

    /// <summary>GET /api/Order/admin — all orders (Admin only)</summary>
    [HttpGet("admin")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAllOrders()
    {
        var orders = await _orderService.GetAllOrdersAsync();
        return Ok(orders);
    }

    /// <summary>PUT /api/Order/admin/{id}/status — update order status (Admin only)</summary>
    [HttpPut("admin/{id:int}/status")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    public async Task<IActionResult> UpdateOrderStatus(int id, [FromBody] UpdateOrderStatusDto dto)
    {
        var updated = await _orderService.UpdateOrderStatusAsync(id, dto.Status);
        if (!updated)
            return NotFound(new { message = $"Order #{id} not found." });

        return Ok(new { message = $"Order #{id} status updated to '{dto.Status}'." });
    }
}
