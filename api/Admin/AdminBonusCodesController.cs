using DiyStore.Api.Auth;
using DiyStore.Api.Domain;
using DiyStore.Api.Identity;
using DiyStore.Api.Persistence;
using DiyStore.Api.Shopping;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DiyStore.Api.Admin;

[ApiController]
[Route("api/admin/bonus-codes")]
[Authorize(Roles = Roles.Admin)]
public class AdminBonusCodesController(AppDbContext db) : ControllerBase
{
    private const string CodeTaken = "A bonus code with this name already exists.";

    private static BonusCodeDto ToDto(BonusCode c) =>
        new(c.Id, c.Code, c.Percent, c.MinOrderValue, c.ExpiresAt, c.MaxUses, c.UsedCount, c.IsActive);

    [HttpGet]
    public async Task<ActionResult<List<BonusCodeDto>>> List()
    {
        var codes = await db.BonusCodes.AsNoTracking().OrderByDescending(c => c.Id).ToListAsync();
        return codes.Select(ToDto).ToList();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<BonusCodeDto>> Get(int id)
    {
        var code = await db.BonusCodes.AsNoTracking().FirstOrDefaultAsync(c => c.Id == id);
        if (code is null) return NotFound(new ErrorResponse(["Bonus code not found."]));
        return ToDto(code);
    }

    [HttpPost]
    public async Task<ActionResult<BonusCodeDto>> Create(BonusCodeRequest request)
    {
        var normalized = BonusCodeRules.Normalize(request.Code);
        if (await db.BonusCodes.AnyAsync(c => c.Code == normalized))
            return BadRequest(new ErrorResponse([CodeTaken]));

        var code = new BonusCode { Code = normalized };
        Apply(code, request);
        db.BonusCodes.Add(code);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(Get), new { id = code.Id }, ToDto(code));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<BonusCodeDto>> Update(int id, BonusCodeRequest request)
    {
        var code = await db.BonusCodes.FirstOrDefaultAsync(c => c.Id == id);
        if (code is null) return NotFound(new ErrorResponse(["Bonus code not found."]));

        var normalized = BonusCodeRules.Normalize(request.Code);
        if (await db.BonusCodes.AnyAsync(c => c.Code == normalized && c.Id != id))
            return BadRequest(new ErrorResponse([CodeTaken]));

        code.Code = normalized;
        Apply(code, request);
        await db.SaveChangesAsync();
        return ToDto(code);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var code = await db.BonusCodes.FirstOrDefaultAsync(c => c.Id == id);
        if (code is null) return NotFound(new ErrorResponse(["Bonus code not found."]));

        db.BonusCodes.Remove(code);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static void Apply(BonusCode code, BonusCodeRequest r)
    {
        code.Percent = r.Percent;
        code.MinOrderValue = r.MinOrderValue;
        code.ExpiresAt = r.ExpiresAt?.Date;
        code.MaxUses = r.MaxUses;
        code.IsActive = r.IsActive;
    }
}
