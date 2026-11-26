using DiyStore.Api.Domain;

namespace DiyStore.Api.Shopping;

/// <summary>Regulile unui cod bonus: cand e acceptat si cat reduce.</summary>
public static class BonusCodeRules
{
    public static string Normalize(string? code) => (code ?? "").Trim().ToUpperInvariant();

    /// <summary>Intoarce reducerea in RON sau motivul pentru care codul nu poate fi folosit.</summary>
    public static (decimal Discount, string? Error) Evaluate(BonusCode? code, decimal subtotal, DateTime nowUtc)
    {
        if (code is null || !code.IsActive)
            return (0m, "This bonus code is not valid.");
        if (code.ExpiresAt is { } last && nowUtc.Date > last.Date)
            return (0m, "This bonus code has expired.");
        if (code.MaxUses is { } max && code.UsedCount >= max)
            return (0m, "This bonus code has reached its usage limit.");
        if (subtotal < code.MinOrderValue)
            return (0m, $"This bonus code requires a minimum order of {code.MinOrderValue:0.00} RON.");

        var discount = Math.Round(subtotal * code.Percent / 100m, 2, MidpointRounding.AwayFromZero);
        return (discount, null);
    }
}
