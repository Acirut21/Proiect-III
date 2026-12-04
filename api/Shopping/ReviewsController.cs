using System.ComponentModel.DataAnnotations;
using DiyStore.Api.Auth;
using DiyStore.Api.Catalog;
using DiyStore.Api.Domain;
using DiyStore.Api.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DiyStore.Api.Shopping;

/// <summary>Continutul unei recenzii: nota, titlul si comentariul (la adaugare si la editare).</summary>
public class ReviewContent
{
    [Required(ErrorMessage = "Rating is required.")]
    [Range(1, 5, ErrorMessage = "Rating must be between 1 and 5.")]
    public int? Rating { get; set; }

    [Required(ErrorMessage = "Title is required.")]
    [StringLength(150, MinimumLength = 2, ErrorMessage = "Title must be between 2 and 150 characters.")]
    public string Title { get; set; } = "";

    [Required(ErrorMessage = "Comment is required.")]
    [StringLength(1000, MinimumLength = 5, ErrorMessage = "Comment must be between 5 and 1000 characters.")]
    public string Comment { get; set; } = "";
}

public class ReviewRequest : ReviewContent
{
    [Range(1, int.MaxValue, ErrorMessage = "Product is required.")]
    public int ProductId { get; set; }
}

/// <summary>
/// Recenziile produselor; citirea vine odata cu pagina produsului. Fiecare cont poate avea o singura recenzie
/// pe produs, pe care o poate edita sau sterge.
/// </summary>
[ApiController]
[Route("api/reviews")]
[Authorize]
public class ReviewsController(AppDbContext db) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<ReviewDto>> Add(ReviewRequest request)
    {
        var userId = User.UserId();
        if (userId is null) return Unauthorized();

        if (!await db.Products.AnyAsync(p => p.Id == request.ProductId))
            return NotFound(new ErrorResponse(["Product not found."]));

        if (await db.Reviews.AnyAsync(x => x.ProductId == request.ProductId && x.UserId == userId))
            return Conflict(new ErrorResponse([AlreadyReviewed]));

        var review = new Review
        {
            ProductId = request.ProductId,
            UserId = userId,
            Rating = request.Rating!.Value,
            Title = request.Title.Trim(),
            Comment = request.Comment.Trim()
        };

        db.Reviews.Add(review);
        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            // Doua cereri simultane: indexul unic (produs, cont) o respinge pe a doua
            if (await db.Reviews.AnyAsync(x => x.ProductId == request.ProductId && x.UserId == userId))
                return Conflict(new ErrorResponse([AlreadyReviewed]));
            throw;
        }

        return Ok(await ToDtoAsync(review));
    }

    /// <summary>Editarea propriei recenzii; data ramane cea originala.</summary>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ReviewDto>> Edit(int id, ReviewContent request)
    {
        var userId = User.UserId();
        if (userId is null) return Unauthorized();

        var review = await db.Reviews.FirstOrDefaultAsync(r => r.Id == id);
        if (review is null)
            return NotFound(new ErrorResponse(["Review not found."]));
        if (review.UserId != userId)
            return StatusCode(StatusCodes.Status403Forbidden, new ErrorResponse(["You can only change your own review."]));

        review.Rating = request.Rating!.Value;
        review.Title = request.Title.Trim();
        review.Comment = request.Comment.Trim();
        await db.SaveChangesAsync();

        return Ok(await ToDtoAsync(review));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var userId = User.UserId();
        if (userId is null) return Unauthorized();

        var review = await db.Reviews.FirstOrDefaultAsync(r => r.Id == id);
        if (review is null)
            return NotFound(new ErrorResponse(["Review not found."]));
        if (review.UserId != userId)
            return StatusCode(StatusCodes.Status403Forbidden, new ErrorResponse(["You can only delete your own review."]));

        db.Reviews.Remove(review);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private const string AlreadyReviewed = "You have already reviewed this product. You can edit your review instead.";

    private async Task<ReviewDto> ToDtoAsync(Review review)
    {
        var userName = await db.Users.Where(u => u.Id == review.UserId).Select(u => u.UserName).FirstOrDefaultAsync();
        return new ReviewDto(review.Id, userName ?? "", review.Rating, review.Title, review.Comment, review.CreatedAt);
    }
}
