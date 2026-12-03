using DiyStore.Api.Auth;
using DiyStore.Api.Identity;
using DiyStore.Api.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DiyStore.Api.Admin;

public record MessageSummaryDto(int Id, string Name, string Email, string Subject, DateTime CreatedAt, bool IsRead);

public record MessageDetailDto(
    int Id, string Name, string Email, string Subject, string Message, DateTime CreatedAt, bool IsRead);

/// <summary>Mesajele primite prin formularul de suport, vazute de administrator.</summary>
[ApiController]
[Route("api/admin/messages")]
[Authorize(Roles = Roles.Admin)]
public class AdminMessagesController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<List<MessageSummaryDto>> List() =>
        await db.ContactMessages
            .AsNoTracking()
            .OrderByDescending(m => m.CreatedAt)
            .Select(m => new MessageSummaryDto(m.Id, m.Name, m.Email, m.Subject, m.CreatedAt, m.IsRead))
            .ToListAsync();

    /// <summary>Deschiderea unui mesaj il marcheaza ca citit (ca in aplicatia veche).</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<MessageDetailDto>> Get(int id)
    {
        var message = await db.ContactMessages.FirstOrDefaultAsync(m => m.Id == id);
        if (message is null)
            return NotFound(new ErrorResponse(["Message not found."]));

        if (!message.IsRead)
        {
            message.IsRead = true;
            await db.SaveChangesAsync();
        }

        return new MessageDetailDto(
            message.Id, message.Name, message.Email, message.Subject, message.Message, message.CreatedAt, message.IsRead);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var deleted = await db.ContactMessages.Where(m => m.Id == id).ExecuteDeleteAsync();
        return deleted == 0 ? NotFound(new ErrorResponse(["Message not found."])) : NoContent();
    }
}
