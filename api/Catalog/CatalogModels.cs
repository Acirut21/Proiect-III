using DiyStore.Api.Domain;

namespace DiyStore.Api.Catalog;

// Raspunsurile API-ului public (rasfoire). Calea imaginilor este relativa la /images.

public record PublicSubcategoryDto(int Id, string Name, string Slug, string? ImagePath);

public record PublicCategoryDto(
    int Id, string Name, string Slug, string? ImagePath,
    IReadOnlyList<PublicSubcategoryDto> Subcategories);

/// <summary>Datele afisate pe cardul unui produs din lista.</summary>
public record ProductCardDto(
    int Id, string Name, string Slug,
    decimal Price, decimal? PreviousPrice, bool IsOnSale, int Stock,
    IReadOnlyList<string> Images);

public record ProductPageDto(
    IReadOnlyList<ProductCardDto> Items,
    int TotalCount, int Page, int PerPage, int TotalPages,
    string Title);

public record NamedSlugDto(string Name, string Slug);

public record SpecificationItemDto(string Name, string Value);

public record ShopDto(
    int Id, string City, string Address, string Hours, string Phone, string Email, string Slug, string? ImagePath);

/// <summary>Un magazin cu starea produsului in el (pagina produsului).</summary>
public record ShopStockDto(int ShopId, string City, string Address, string Phone, bool InStock);

public record ReviewDto(int Id, string UserName, int Rating, string Title, string Comment, DateTime CreatedAt);

public record ProductDetailPageDto(
    int Id, string Name, string Slug, string Description,
    decimal Price, decimal? PreviousPrice, bool IsOnSale, int Stock,
    string ManufacturerName, string? ManufacturerLogoPath, string Model,
    NamedSlugDto Category, NamedSlugDto Subcategory,
    IReadOnlyList<string> DeliveryMethods,
    IReadOnlyList<string> Images,
    IReadOnlyList<SpecificationItemDto> Specifications,
    IReadOnlyList<ProductCardDto> Similar,
    IReadOnlyList<ReviewDto> Reviews,
    IReadOnlyList<ShopStockDto> Shops);

/// <summary>Valorile existente, pentru sugestiile din panoul de filtre.</summary>
public record FacetValueDto(string Value, int Count);

public record SpecFacetDto(string Name, IReadOnlyList<FacetValueDto> Values);

public record RatingFacetDto(int MinRating, int Count);

/// <summary>Filtrele de magazin disponibile pentru categoria curenta, cu numarul de produse la fiecare.</summary>
public record FacetsDto(
    IReadOnlyList<FacetValueDto> Brands,
    decimal? MinPrice,
    decimal? MaxPrice,
    int InStock,
    int OnSale,
    IReadOnlyList<FacetValueDto> Delivery,
    IReadOnlyList<RatingFacetDto> Ratings,
    IReadOnlyList<SpecFacetDto> Specs);

public record FilterOptionsDto(IReadOnlyList<string> Suppliers, IReadOnlyList<string> Models);

public record HomeDto(
    IReadOnlyList<PublicCategoryDto> Categories,
    IReadOnlyList<ProductCardDto> FeaturedProducts);

public static class CatalogMapping
{
    public static ShopDto ToDto(this Shop s) =>
        new(s.Id, s.City, s.Address, s.Hours, s.Phone, s.Email, s.Slug, s.ImagePath);

    public static PublicSubcategoryDto ToPublic(this Subcategory s) =>
        new(s.Id, s.Name, s.Slug, s.ImagePath);

    public static PublicCategoryDto ToPublic(this Category c) =>
        new(c.Id, c.Name, c.Slug, c.ImagePath,
            c.Subcategories.OrderBy(s => s.Id).Select(s => s.ToPublic()).ToList());

    public static ProductCardDto ToCard(this Product p) =>
        new(p.Id, p.Name, p.Slug, p.Price, p.PreviousPrice, p.IsOnSale, p.Stock,
            p.Images.OrderBy(i => i.SortOrder).Select(i => i.Path).ToList());
}
