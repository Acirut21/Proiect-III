using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;
using DiyStore.Api.Domain;

namespace DiyStore.Api.Shopping;

public class CheckoutRequest : CartRequest
{
    [Required(ErrorMessage = "Full name is required.")]
    [StringLength(150, MinimumLength = 2, ErrorMessage = "Full name must be between 2 and 150 characters.")]
    public string FullName { get; set; } = "";

    /// <summary>Obligatorie la livrare cu curierul; la ridicarea din magazin poate lipsi.</summary>
    [StringLength(500, ErrorMessage = "Address cannot exceed 500 characters.")]
    public string? Address { get; set; }

    [Required(ErrorMessage = "Phone is required.")]
    [RegularExpression(@"^\+?[0-9 .\-()]{7,20}$", ErrorMessage = "Please enter a valid phone number.")]
    public string Phone { get; set; } = "";

    /// <summary>"Card" sau "OnDelivery".</summary>
    [Required(ErrorMessage = "Please choose a payment method.")]
    public string PaymentMethod { get; set; } = "";

    // Doar pentru plata cu cardul (simulata)
    public string? CardNumber { get; set; }
    public string? CardExpiry { get; set; }
    public string? CardCvv { get; set; }
}

public record OrderItemDto(int? ProductId, string Name, string Slug, decimal UnitPrice, int Quantity, decimal Subtotal);

public record OrderDto(
    int Id, DateTime CreatedAt, string Status,
    string FullName, string Address, string Phone,
    string DeliveryMethod, string PaymentMethod, string? CardBrand, string? CardLast4,
    decimal Subtotal, decimal Discount, string? BonusCode, decimal ShippingCost, decimal Total,
    IReadOnlyList<OrderItemDto> Items);

public record OrderSummaryDto(
    int Id, DateTime CreatedAt, string Status, string DeliveryMethod, int ItemCount, decimal Total);

public static class OrderMapping
{
    public static OrderDto ToDto(this Order o) =>
        new(o.Id, o.CreatedAt, o.Status, o.FullName, o.Address, o.Phone,
            o.DeliveryMethod.ToNames().FirstOrDefault() ?? "", o.PaymentMethod, o.CardBrand, o.CardLast4,
            o.Subtotal, o.Discount, o.BonusCode, o.ShippingCost, o.Total,
            o.Items.OrderBy(i => i.Id)
                .Select(i => new OrderItemDto(i.ProductId, i.ProductName, i.ProductSlug,
                    i.PriceAtPurchase, i.Quantity, i.PriceAtPurchase * i.Quantity))
                .ToList());
}
