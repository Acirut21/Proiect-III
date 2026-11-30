using DiyStore.Api.Auth;
using DiyStore.Api.Domain;
using DiyStore.Api.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DiyStore.Api.Shopping;

/// <summary>Plasarea si consultarea comenzilor utilizatorului autentificat.</summary>
[ApiController]
[Route("api/orders")]
[Authorize]
public class OrdersController(AppDbContext db, CartCalculator calculator) : ControllerBase
{
    private const int MaxLines = 100;
    private const int MaxQuantity = 1000;

    private ActionResult Fail(params string[] messages) => BadRequest(new ErrorResponse(messages));

    /// <summary>Comenzile utilizatorului, cele mai recente primele.</summary>
    [HttpGet]
    public async Task<ActionResult<List<OrderSummaryDto>>> List()
    {
        var userId = User.UserId();
        var orders = await db.Orders
            .AsNoTracking()
            .Where(o => o.UserId == userId)
            .OrderByDescending(o => o.CreatedAt)
            .ThenByDescending(o => o.Id)
            .Select(o => new
            {
                o.Id, o.CreatedAt, o.Status, o.DeliveryMethod, o.Total,
                ItemCount = o.Items.Sum(i => i.Quantity)
            })
            .ToListAsync();

        return orders
            .Select(o => new OrderSummaryDto(
                o.Id, o.CreatedAt, o.Status, o.DeliveryMethod.ToNames().FirstOrDefault() ?? "", o.ItemCount, o.Total))
            .ToList();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<OrderDto>> Get(int id)
    {
        var userId = User.UserId();
        var order = await db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id && o.UserId == userId);

        // Comanda altui utilizator se comporta ca una inexistenta
        if (order is null) return NotFound(new ErrorResponse(["Order not found."]));
        return order.ToDto();
    }

    [HttpPost]
    public async Task<ActionResult<OrderDto>> Place(CheckoutRequest request)
    {
        var userId = User.UserId();
        if (userId is null) return Unauthorized();

        if (request.Items.Count == 0) return Fail("Your cart is empty.");
        if (request.Items.Count > MaxLines)
            return Fail($"A cart can hold at most {MaxLines} different products.");
        if (request.Items.Any(i => i.Quantity < 1 || i.Quantity > MaxQuantity))
            return Fail($"Quantity must be between 1 and {MaxQuantity}.");
        if (!PaymentMethods.IsValid(request.PaymentMethod))
            return Fail("Please choose a valid payment method.");
        if (!DeliveryMethodExtensions.TryParseSingle(request.DeliveryMethod, out var delivery))
            return Fail("Please choose a delivery method.");

        var address = (request.Address ?? "").Trim();
        if (delivery == DeliveryMethod.Courier && address.Length == 0)
            return Fail("Address is required for courier delivery.");

        string? cardBrand = null, cardLast4 = null;
        if (request.PaymentMethod == PaymentMethods.Card)
        {
            var digits = CardSimulation.Digits(request.CardNumber);
            var errors = new List<string>();
            if (!CardSimulation.PassesLuhn(digits)) errors.Add("Card number is not valid.");
            if (!CardSimulation.ExpiryIsValid(request.CardExpiry, DateTime.UtcNow)) errors.Add("Card expiry date is not valid.");
            if (!CardSimulation.CvvIsValid(request.CardCvv)) errors.Add("Card security code (CVV) is not valid.");
            if (errors.Count > 0) return Fail([.. errors]);

            // Din datele cardului se pastreaza doar tipul si ultimele 4 cifre
            cardBrand = CardSimulation.Brand(digits);
            cardLast4 = digits[^4..];
        }

        // Totalul se calculeaza mereu pe server, cu preturile si stocurile reale
        var summary = await calculator.BuildAsync(request.Items, request.DeliveryMethod, request.BonusCode);

        var problems = summary.Lines
            .Where(l => l.Problem is not null)
            .Select(l => l.Problem == "OutOfStock"
                ? $"{l.Name} is out of stock."
                : $"Only {l.Stock} unit(s) of {l.Name} are available.")
            .ToList();
        if (summary.RemovedProductIds.Count > 0) problems.Add("Some products are no longer available.");
        if (summary.DeliveryConflict) problems.Add("The products in your cart have no delivery method in common.");
        else if (summary.DeliveryMethod != request.DeliveryMethod)
            problems.Add("The selected delivery method is not available for these products.");
        if (summary.BonusCodeError is not null) problems.Add(summary.BonusCodeError);
        if (summary.Lines.Count == 0) problems.Add("Your cart is empty.");
        if (problems.Count > 0) return Fail([.. problems]);

        var bonusCode = summary.BonusCode;

        await using var tx = await db.Database.BeginTransactionAsync();

        // Scaderea stocului e o singura instructiune conditionata: daca intre timp altcineva a luat produsul,
        // nu se scade nimic si comanda e refuzata (fara stoc negativ)
        foreach (var line in summary.Lines)
        {
            var id = line.ProductId;
            var quantity = line.Quantity;
            var updated = await db.Products
                .Where(p => p.Id == id && p.Stock >= quantity)
                .ExecuteUpdateAsync(s => s.SetProperty(p => p.Stock, p => p.Stock - quantity));
            if (updated == 0)
            {
                await tx.RollbackAsync();
                return Fail($"Not enough stock for {line.Name}. Please review your cart.");
            }
        }

        if (bonusCode is not null)
        {
            var used = await db.BonusCodes
                .Where(c => c.Code == bonusCode && c.IsActive && (c.MaxUses == null || c.UsedCount < c.MaxUses))
                .ExecuteUpdateAsync(s => s.SetProperty(c => c.UsedCount, c => c.UsedCount + 1));
            if (used == 0)
            {
                await tx.RollbackAsync();
                return Fail("This bonus code has reached its usage limit.");
            }
        }

        var order = new Order
        {
            UserId = userId,
            FullName = request.FullName.Trim(),
            Address = delivery == DeliveryMethod.Courier ? address : "",
            Phone = request.Phone.Trim(),
            DeliveryMethod = delivery,
            PaymentMethod = request.PaymentMethod,
            CardBrand = cardBrand,
            CardLast4 = cardLast4,
            Subtotal = summary.Subtotal,
            Discount = summary.Discount,
            BonusCode = bonusCode,
            ShippingCost = summary.ShippingCost,
            Total = summary.Total,
            Items = summary.Lines.Select(l => new OrderItem
            {
                ProductId = l.ProductId,
                ProductName = l.Name,
                ProductSlug = l.Slug,
                PriceAtPurchase = l.UnitPrice,
                Quantity = l.Quantity
            }).ToList()
        };

        db.Orders.Add(order);
        await db.SaveChangesAsync();
        await tx.CommitAsync();

        return CreatedAtAction(nameof(Get), new { id = order.Id }, order.ToDto());
    }
}
