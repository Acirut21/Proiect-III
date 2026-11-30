using System.Globalization;
using DiyStore.Api.Domain;

namespace DiyStore.Api.Catalog;

/// <summary>
/// Filtrul avansat al listei de produse: conditii legate prin AND / OR, citite de la stanga la dreapta,
/// cu AND mai puternic decat OR (ca in SQL): "a AND b OR c" inseamna "(a AND b) OR c".
/// Format in adresa: <c>camp,operator,valoare;and;camp,operator,valoare;or;...</c>, cu valoarea codata URL.
/// Campuri: price, stock (gte, lte, eq), model, supplier (contains, eq), delivery (eq: Courier sau StorePickup).
/// </summary>
public class ProductFilter
{
    public const int MaxConditions = 10;
    private const int MaxTextLength = 100;

    private record Condition(string Field, string Op, decimal Number, string Text, DeliveryMethod Delivery);

    /// <summary>Grupuri de conditii legate prin AND; grupurile sunt legate intre ele prin OR.</summary>
    private readonly List<List<Condition>> groups = [];

    /// <summary>Un text gol sau lipsa inseamna "fara filtru" (rezultat null, fara eroare).</summary>
    public static bool TryParse(string? text, out ProductFilter? filter, out string? problem)
    {
        filter = null;
        problem = null;
        if (string.IsNullOrWhiteSpace(text)) return true;

        var tokens = text.Split(';');
        // conditie (; conector ; conditie)*  =>  numar impar de elemente
        if (tokens.Length % 2 == 0 || tokens.Length > MaxConditions * 2 - 1)
        {
            problem = $"Invalid filter: use between 1 and {MaxConditions} conditions joined by AND / OR.";
            return false;
        }

        var parsed = new ProductFilter();
        var group = new List<Condition>();
        parsed.groups.Add(group);

        for (var i = 0; i < tokens.Length; i++)
        {
            if (i % 2 == 1)
            {
                var join = tokens[i].Trim().ToLowerInvariant();
                if (join == "or")
                {
                    group = [];
                    parsed.groups.Add(group);
                }
                else if (join != "and")
                {
                    problem = "Invalid filter: conditions must be joined by AND or OR.";
                    return false;
                }
                continue;
            }

            var condition = ParseCondition(tokens[i], out problem);
            if (condition is null) return false;
            group.Add(condition);
        }

        filter = parsed;
        return true;
    }

    private static Condition? ParseCondition(string token, out string? problem)
    {
        problem = null;
        var parts = token.Split(',');
        if (parts.Length != 3)
        {
            problem = "Invalid filter: each condition needs a field, an operator and a value.";
            return null;
        }

        var field = parts[0].Trim().ToLowerInvariant();
        var op = parts[1].Trim().ToLowerInvariant();
        string value;
        try
        {
            value = Uri.UnescapeDataString(parts[2]).Trim();
        }
        catch (UriFormatException)
        {
            problem = "Invalid filter: the value is not valid.";
            return null;
        }

        if (value.Length == 0 || value.Length > MaxTextLength)
        {
            problem = $"Invalid filter: a value must have between 1 and {MaxTextLength} characters.";
            return null;
        }

        switch (field)
        {
            case "price" or "stock":
                if (op is not ("gte" or "lte" or "eq"))
                {
                    problem = $"Invalid filter: the operator \"{op}\" does not apply to {field}.";
                    return null;
                }
                if (!decimal.TryParse(value, NumberStyles.Number, CultureInfo.InvariantCulture, out var number)
                    || number < 0 || number > 99999999m)
                {
                    problem = $"Invalid filter: {field} needs a number of at least 0.";
                    return null;
                }
                return new Condition(field, op, number, "", DeliveryMethod.None);

            case "model" or "supplier":
                if (op is not ("contains" or "eq"))
                {
                    problem = $"Invalid filter: the operator \"{op}\" does not apply to {field}.";
                    return null;
                }
                return new Condition(field, op, 0m, value, DeliveryMethod.None);

            case "delivery":
                if (op != "eq" || !DeliveryMethodExtensions.TryParseSingle(value, out var method))
                {
                    problem = "Invalid filter: delivery must be Courier or StorePickup.";
                    return null;
                }
                return new Condition(field, op, 0m, "", method);

            default:
                problem = $"Invalid filter: unknown field \"{field}\".";
                return null;
        }
    }

    /// <summary>Produsele care indeplinesc filtrul, pornind de la o interogare deja filtrata.</summary>
    public IQueryable<Product> Apply(IQueryable<Product> products)
    {
        if (groups.Count == 1)
            return ApplyGroup(products, groups[0]);

        // Cu OR: unim id-urile produselor din fiecare grup si le cerem o singura data
        IQueryable<int>? ids = null;
        foreach (var group in groups)
        {
            var groupIds = ApplyGroup(products, group).Select(p => p.Id);
            ids = ids is null ? groupIds : ids.Union(groupIds);
        }

        var wanted = ids!;
        return products.Where(p => wanted.Contains(p.Id));
    }

    private static IQueryable<Product> ApplyGroup(IQueryable<Product> products, List<Condition> group)
    {
        foreach (var c in group)
            products = ApplyCondition(products, c);
        return products;
    }

    private static IQueryable<Product> ApplyCondition(IQueryable<Product> products, Condition c)
    {
        var number = c.Number;
        var integer = (int)Math.Min(c.Number, int.MaxValue);
        var text = c.Text;
        var method = c.Delivery;

        return (c.Field, c.Op) switch
        {
            ("price", "gte") => products.Where(p => p.Price >= number),
            ("price", "lte") => products.Where(p => p.Price <= number),
            ("price", _) => products.Where(p => p.Price == number),
            ("stock", "gte") => products.Where(p => p.Stock >= integer),
            ("stock", "lte") => products.Where(p => p.Stock <= integer),
            ("stock", _) => products.Where(p => p.Stock == integer),
            ("model", "contains") => products.Where(p => p.Model.Contains(text)),
            ("model", _) => products.Where(p => p.Model == text),
            ("supplier", "contains") => products.Where(p => p.ManufacturerName.Contains(text)),
            ("supplier", _) => products.Where(p => p.ManufacturerName == text),
            _ => products.Where(p => (p.DeliveryMethods & method) == method),
        };
    }
}
