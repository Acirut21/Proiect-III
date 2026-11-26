namespace DiyStore.Api.Shopping;

/// <summary>
/// Plata cu cardul este simulata: datele se verifica la forma (Luhn, expirare, CVV), nu se trimit nicaieri
/// si nu se salveaza; din ele se pastreaza doar tipul cardului si ultimele 4 cifre.
/// </summary>
public static class CardSimulation
{
    public static string Digits(string? value) => new((value ?? "").Where(char.IsDigit).ToArray());

    public static bool PassesLuhn(string digits)
    {
        if (digits.Length is < 13 or > 19) return false;
        var sum = 0;
        var doubleIt = false;
        for (var i = digits.Length - 1; i >= 0; i--)
        {
            var d = digits[i] - '0';
            if (doubleIt)
            {
                d *= 2;
                if (d > 9) d -= 9;
            }
            sum += d;
            doubleIt = !doubleIt;
        }
        return sum % 10 == 0;
    }

    public static string Brand(string digits) => digits switch
    {
        _ when digits.StartsWith('4') => "Visa",
        _ when digits.Length >= 2 && int.TryParse(digits.AsSpan(0, 2), out var two) && two is >= 51 and <= 55 => "Mastercard",
        _ when digits.Length >= 4 && int.TryParse(digits.AsSpan(0, 4), out var four) && four is >= 2221 and <= 2720 => "Mastercard",
        _ when digits.StartsWith("34") || digits.StartsWith("37") => "Amex",
        _ => "Card"
    };

    /// <summary>"MM/YY" (sau "MM/YYYY"): luna valida si cardul sa nu fie expirat in luna curenta sau mai devreme.</summary>
    public static bool ExpiryIsValid(string? expiry, DateTime nowUtc)
    {
        var parts = (expiry ?? "").Trim().Split('/');
        if (parts.Length != 2 || !int.TryParse(parts[0], out var month) || !int.TryParse(parts[1], out var year))
            return false;
        if (month is < 1 or > 12) return false;
        if (parts[1].Trim().Length == 2) year += 2000;
        else if (parts[1].Trim().Length != 4) return false;
        // Valabil pana la sfarsitul lunii inscrise
        return new DateTime(year, month, 1).AddMonths(1) > new DateTime(nowUtc.Year, nowUtc.Month, 1);
    }

    public static bool CvvIsValid(string? cvv) => cvv is { Length: 3 or 4 } && cvv.All(char.IsDigit);
}
