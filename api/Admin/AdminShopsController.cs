using DiyStore.Api.Auth;
using DiyStore.Api.Catalog;
using DiyStore.Api.Domain;
using DiyStore.Api.Identity;
using DiyStore.Api.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DiyStore.Api.Admin;

[ApiController]
[Route("api/admin/shops")]
[Authorize(Roles = Roles.Admin)]
public class AdminShopsController(AppDbContext db, IImageStorage images) : ControllerBase
{
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ShopDto>> Get(int id)
    {
        var shop = await db.Shops.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id);
        if (shop is null)
            return NotFound(new ErrorResponse(["Shop not found."]));

        return shop.ToDto();
    }

    [HttpPost]
    public async Task<ActionResult<ShopDto>> Create([FromForm] ShopForm form)
    {
        var image = PickImage(form.Image);
        var problem = image is null ? null : images.Validate(image);
        if (problem is not null)
            return BadRequest(new ErrorResponse([problem]));

        var shop = new Shop
        {
            City = form.City.Trim(),
            Address = form.Address.Trim(),
            Hours = form.Hours.Trim(),
            Phone = form.Phone.Trim(),
            Email = form.Email.Trim(),
            Slug = await UniqueSlugAsync(form.City.Trim(), form.Address.Trim(), 0)
        };

        string? savedPath = null;
        try
        {
            if (image is not null)
            {
                savedPath = await images.SaveAsync(image, "shops");
                shop.ImagePath = savedPath;
            }

            db.Shops.Add(shop);
            await db.SaveChangesAsync();
        }
        catch
        {
            images.Delete(savedPath);
            throw;
        }

        return CreatedAtAction(nameof(Get), new { id = shop.Id }, shop.ToDto());
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ShopDto>> Update(int id, [FromForm] ShopForm form)
    {
        var shop = await db.Shops.FirstOrDefaultAsync(s => s.Id == id);
        if (shop is null)
            return NotFound(new ErrorResponse(["Shop not found."]));

        var image = PickImage(form.Image);
        var problem = image is null ? null : images.Validate(image);
        if (problem is not null)
            return BadRequest(new ErrorResponse([problem]));

        var city = form.City.Trim();
        var address = form.Address.Trim();
        if (city != shop.City || address != shop.Address)
            shop.Slug = await UniqueSlugAsync(city, address, shop.Id);

        shop.City = city;
        shop.Address = address;
        shop.Hours = form.Hours.Trim();
        shop.Phone = form.Phone.Trim();
        shop.Email = form.Email.Trim();

        string? newPath = null;
        string? oldPath = null;
        try
        {
            // Fara poza noua, cea existenta ramane
            if (image is not null)
            {
                newPath = await images.SaveAsync(image, "shops");
                oldPath = shop.ImagePath;
                shop.ImagePath = newPath;
            }

            await db.SaveChangesAsync();
        }
        catch
        {
            images.Delete(newPath);
            throw;
        }

        images.Delete(oldPath);
        return shop.ToDto();
    }

    /// <summary>Sterge magazinul; disponibilitatea produselor in el se sterge odata cu el.</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var shop = await db.Shops.FirstOrDefaultAsync(s => s.Id == id);
        if (shop is null)
            return NotFound(new ErrorResponse(["Shop not found."]));

        var file = shop.ImagePath;
        db.Shops.Remove(shop);
        await db.SaveChangesAsync();
        images.Delete(file);

        return NoContent();
    }

    private Task<string> UniqueSlugAsync(string city, string address, int excludeId)
    {
        var baseSlug = Slugs.From($"{city} {address}", "shop", 150);
        return Slugs.UniqueAsync(baseSlug, candidate =>
            db.Shops.AnyAsync(s => s.Slug == candidate && s.Id != excludeId));
    }

    private static IFormFile? PickImage(IFormFile? file) =>
        file is { Length: > 0 } ? file : null;
}
