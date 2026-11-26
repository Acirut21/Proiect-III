using DiyStore.Api.Identity;

namespace DiyStore.Api.Domain;

public static class OrderStatus
{
    public const string Pending = "Pending";
}

public static class PaymentMethods
{
    /// <summary>Plata cu cardul (simulata; se pastreaza doar tipul cardului si ultimele 4 cifre).</summary>
    public const string Card = "Card";

    /// <summary>Plata la primirea coletului sau la ridicarea din magazin.</summary>
    public const string OnDelivery = "OnDelivery";

    public static bool IsValid(string? value) => value is Card or OnDelivery;
}

public class Order
{
    public int Id { get; set; }
    public required string UserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string Status { get; set; } = OrderStatus.Pending;

    public required string FullName { get; set; }
    /// <summary>Adresa de livrare; goala la ridicarea din magazin.</summary>
    public string Address { get; set; } = "";
    public required string Phone { get; set; }

    public DeliveryMethod DeliveryMethod { get; set; }
    public required string PaymentMethod { get; set; }
    public string? CardBrand { get; set; }
    public string? CardLast4 { get; set; }

    public decimal Subtotal { get; set; }
    public decimal Discount { get; set; }
    /// <summary>Codul folosit, pastrat ca text ca sa ramana vizibil si daca administratorul il sterge.</summary>
    public string? BonusCode { get; set; }
    public decimal ShippingCost { get; set; }
    public decimal Total { get; set; }

    public AppUser? User { get; set; }
    public List<OrderItem> Items { get; set; } = [];
}

public class OrderItem
{
    public int Id { get; set; }
    public int OrderId { get; set; }

    /// <summary>Devine null daca produsul este sters ulterior; comanda isi pastreaza numele si pretul.</summary>
    public int? ProductId { get; set; }
    public required string ProductName { get; set; }
    public string ProductSlug { get; set; } = "";

    /// <summary>Pretul unitar din momentul cumpararii.</summary>
    public decimal PriceAtPurchase { get; set; }
    public int Quantity { get; set; }

    public Order? Order { get; set; }
    public Product? Product { get; set; }
}
