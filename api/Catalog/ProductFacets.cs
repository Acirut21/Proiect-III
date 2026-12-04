using DiyStore.Api.Domain;
using DiyStore.Api.Persistence;

namespace DiyStore.Api.Catalog;

/// <summary>
/// Filtrele de magazin alese din bara laterala: producator, disponibilitate, livrare, nota minima si
/// specificatii (putere etc.). In cadrul unui filtru valorile alese se aduna (SAU: Bosch sau Makita);
/// intre filtre diferite trebuie sa fie toate adevarate (SI).
/// </summary>
public class ProductFacets
{
    public const int MaxValues = 20;

    public IReadOnlyList<string> Brands { get; init; } = [];
    public bool InStock { get; init; }
    public int MinRating { get; init; }
    public IReadOnlyList<DeliveryMethod> Delivery { get; init; } = [];

    /// <summary>Specificatii alese, grupate pe nume: "Putere" -> ["800 W", "1200 W"].</summary>
    public IReadOnlyList<(string Name, IReadOnlyList<string> Values)> Specs { get; init; } = [];

    /// <summary>Valorile de specificatie vin ca "Nume|Valoare"; cele fara bara se ignora.</summary>
    public static ProductFacets From(
        string[]? brand, bool inStock, int minRating, string[]? delivery, string[]? spec)
    {
        var specs = (spec ?? [])
            .Take(MaxValues)
            .Select(s => s.Split('|', 2))
            .Where(parts => parts.Length == 2 && parts[0].Trim().Length > 0 && parts[1].Trim().Length > 0)
            .GroupBy(parts => parts[0].Trim())
            .Select(g => (g.Key, (IReadOnlyList<string>)g.Select(parts => parts[1].Trim()).Distinct().ToList()))
            .ToList();

        var methods = (delivery ?? [])
            .Select(d => DeliveryMethodExtensions.TryParseSingle(d, out var m) ? m : (DeliveryMethod?)null)
            .OfType<DeliveryMethod>()
            .Distinct()
            .ToList();

        return new ProductFacets
        {
            Brands = (brand ?? []).Take(MaxValues).Select(b => b.Trim()).Where(b => b.Length > 0).Distinct().ToList(),
            InStock = inStock,
            MinRating = Math.Clamp(minRating, 0, 5),
            Delivery = methods,
            Specs = specs
        };
    }

    public bool IsEmpty => Brands.Count == 0 && !InStock && MinRating == 0 && Delivery.Count == 0 && Specs.Count == 0;

    public IQueryable<Product> Apply(IQueryable<Product> products, AppDbContext db)
    {
        if (Brands.Count > 0)
        {
            var brands = Brands.ToList();
            products = products.Where(p => brands.Contains(p.ManufacturerName));
        }

        if (InStock)
            products = products.Where(p => p.Stock > 0);

        if (Delivery.Count > 0)
        {
            // Produsul trebuie sa accepte cel putin una dintre modalitatile alese
            var any = Delivery.Aggregate(DeliveryMethod.None, (all, m) => all | m);
            products = products.Where(p => (p.DeliveryMethods & any) != DeliveryMethod.None);
        }

        if (MinRating > 0)
        {
            var minimum = (double)MinRating;
            var rated = db.Reviews
                .GroupBy(r => r.ProductId)
                .Where(g => g.Average(r => (double)r.Rating) >= minimum)
                .Select(g => g.Key);
            products = products.Where(p => rated.Contains(p.Id));
        }

        foreach (var (name, values) in Specs)
        {
            var specName = name;
            var specValues = values.ToList();
            var matching = db.ProductSpecifications
                .Where(s => s.Name == specName && specValues.Contains(s.Value))
                .Select(s => s.ProductId);
            products = products.Where(p => matching.Contains(p.Id));
        }

        return products;
    }

    /// <summary>Ordonarea listei; orice alta valoare inseamna ordinea implicita (dupa id).</summary>
    public static IQueryable<Product> Sort(IQueryable<Product> products, string? sort) => sort switch
    {
        "price-asc" => products.OrderBy(p => p.Price).ThenBy(p => p.Id),
        "price-desc" => products.OrderByDescending(p => p.Price).ThenBy(p => p.Id),
        "name" => products.OrderBy(p => p.Name).ThenBy(p => p.Id),
        "newest" => products.OrderByDescending(p => p.Id),
        _ => products.OrderBy(p => p.Id)
    };
}
