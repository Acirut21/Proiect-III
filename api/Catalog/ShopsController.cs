using DiyStore.Api.Auth;
using DiyStore.Api.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DiyStore.Api.Catalog;

/// <summary>Magazinele fizice: public, fara autentificare.</summary>
[ApiController]
[Route("api/shops")]
public class ShopsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<ShopDto>>> List()
    {
        var shops = await db.Shops.AsNoTracking().OrderBy(s => s.Id).ToListAsync();
        return shops.Select(s => s.ToDto()).ToList();
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<ShopDto>> Get(string slug)
    {
        var shop = await db.Shops.AsNoTracking().FirstOrDefaultAsync(s => s.Slug == slug);
        if (shop is null)
            return NotFound(new ErrorResponse(["Shop not found."]));

        return shop.ToDto();
    }
}
