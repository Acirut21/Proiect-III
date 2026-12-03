using System.ComponentModel.DataAnnotations;
using DiyStore.Api.Domain;
using DiyStore.Api.Persistence;
using Microsoft.AspNetCore.Mvc;

namespace DiyStore.Api.Catalog;

public class ContactMessageRequest
{
    [Required(ErrorMessage = "Full name is required.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "Name must be between 2 and 100 characters.")]
    public string Name { get; set; } = "";

    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Please enter a valid email address.")]
    [StringLength(254, ErrorMessage = "Email cannot exceed 254 characters.")]
    public string Email { get; set; } = "";

    [Required(ErrorMessage = "Subject is required.")]
    [StringLength(200, MinimumLength = 2, ErrorMessage = "Subject must be between 2 and 200 characters.")]
    public string Subject { get; set; } = "";

    [Required(ErrorMessage = "Message is required.")]
    [StringLength(2000, MinimumLength = 10, ErrorMessage = "Message must be between 10 and 2000 characters.")]
    public string Message { get; set; } = "";
}

/// <summary>Formularul de suport / contact: public, fara autentificare.</summary>
[ApiController]
[Route("api/support")]
public class SupportController(AppDbContext db) : ControllerBase
{
    [HttpPost("messages")]
    public async Task<IActionResult> Send(ContactMessageRequest request)
    {
        var name = request.Name.Trim();
        db.ContactMessages.Add(new ContactMessage
        {
            Name = name,
            Email = request.Email.Trim(),
            Subject = request.Subject.Trim(),
            Message = request.Message.Trim()
        });
        await db.SaveChangesAsync();

        return Ok(new { name });
    }
}
