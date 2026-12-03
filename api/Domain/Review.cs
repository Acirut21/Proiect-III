using DiyStore.Api.Identity;

namespace DiyStore.Api.Domain;

/// <summary>Recenzia unui produs, scrisa de un utilizator autentificat.</summary>
public class Review
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public required string UserId { get; set; }

    /// <summary>Nota de la 1 la 5 stele.</summary>
    public int Rating { get; set; }
    public required string Title { get; set; }
    public required string Comment { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Product? Product { get; set; }
    public AppUser? User { get; set; }
}
