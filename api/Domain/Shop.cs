namespace DiyStore.Api.Domain;

/// <summary>Un magazin fizic al retelei.</summary>
public class Shop
{
    public int Id { get; set; }
    public required string City { get; set; }
    public required string Address { get; set; }
    public required string Hours { get; set; }
    public required string Phone { get; set; }
    public required string Email { get; set; }
    public required string Slug { get; set; }
    public string? ImagePath { get; set; }
}

/// <summary>Daca un produs se gaseste intr-un magazin si daca este pe stoc acolo (cheie compusa: produs + magazin).</summary>
public class ProductShopAvailability
{
    public int ProductId { get; set; }
    public int ShopId { get; set; }
    public bool InStock { get; set; } = true;

    public Product? Product { get; set; }
    public Shop? Shop { get; set; }
}
