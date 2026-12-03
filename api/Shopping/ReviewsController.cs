using System.ComponentModel.DataAnnotations;
using DiyStore.Api.Auth;
using DiyStore.Api.Catalog;
using DiyStore.Api.Domain;
using DiyStore.Api.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace DiyStore.Api.Shopping;

public class ReviewRequest
{
    [Range(1, int.MaxValue, ErrorMessage = "Product is required.")]
    public int ProductId { get; set; }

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

/// <summary>Recenziile produselor; citirea vine odata cu pagina produsului, aici doar se adauga.</summary>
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

        var review = new Review
        {
            ProductId = request.ProductId,
            UserId = userId,
            Rating = request.Rating!.Value,
            Title = request.Title.Trim(),
            Comment = request.Comment.Trim()
        };

        db.Reviews.Add(review);
        await db.SaveChangesAsync();

        var userName = await db.Users.Where(u => u.Id == userId).Select(u => u.UserName).FirstOrDefaultAsync();
        return Ok(new ReviewDto(review.Id, userName ?? "", review.Rating, review.Title, review.Comment, review.CreatedAt));
    }
}
