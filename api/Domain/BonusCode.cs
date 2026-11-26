namespace DiyStore.Api.Domain;

/// <summary>Cod de reducere procentuala, gestionat de administrator.</summary>
public class BonusCode
{
    public int Id { get; set; }

    /// <summary>Se pastreaza cu litere mari; clientul il poate scrie in orice fel.</summary>
    public required string Code { get; set; }

    /// <summary>Reducerea in procente (1-100) aplicata valorii produselor, fara livrare.</summary>
    public int Percent { get; set; }

    /// <summary>Valoarea minima a produselor din comanda pentru ca codul sa fie acceptat.</summary>
    public decimal MinOrderValue { get; set; }

    /// <summary>Ultima zi in care codul e valabil (inclusiv); null = fara expirare.</summary>
    public DateTime? ExpiresAt { get; set; }

    /// <summary>Numarul maxim de folosiri; null = nelimitat.</summary>
    public int? MaxUses { get; set; }

    public int UsedCount { get; set; }

    public bool IsActive { get; set; } = true;
}
