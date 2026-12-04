using System.ComponentModel.DataAnnotations;
using DiyStore.Api.Catalog;
using DiyStore.Api.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace DiyStore.Api.Auth;

public class UsernameRequest
{
    [Required(ErrorMessage = "Username is required.")]
    [StringLength(100, ErrorMessage = "Username cannot exceed 100 characters.")]
    public string Username { get; set; } = "";
}

public class EmailRequest
{
    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Invalid email address.")]
    [StringLength(256, ErrorMessage = "Email cannot exceed 256 characters.")]
    public string Email { get; set; } = "";
}

public class AddressRequest
{
    [Required(ErrorMessage = "Address is required.")]
    [StringLength(500, ErrorMessage = "Address cannot exceed 500 characters.")]
    public string Address { get; set; } = "";
}

public class ChangePasswordRequest
{
    public string? CurrentPassword { get; set; }
    public string? NewPassword { get; set; }
    public string? ConfirmPassword { get; set; }
}

public class PictureRequest
{
    public IFormFile? Image { get; set; }
}

/// <summary>Contul utilizatorului autentificat: nume, email, adresa, parola si poza de profil.</summary>
[ApiController]
[Route("api/profile")]
[Authorize]
public class ProfileController(UserManager<AppUser> users, IImageStorage images) : ControllerBase
{
    [HttpPut("username")]
    public Task<ActionResult<UserInfo>> Username(UsernameRequest request) =>
        Apply(user => users.SetUserNameAsync(user, request.Username.Trim()));

    [HttpPut("email")]
    public Task<ActionResult<UserInfo>> Email(EmailRequest request) =>
        Apply(user => users.SetEmailAsync(user, request.Email.Trim()));

    [HttpPut("address")]
    public Task<ActionResult<UserInfo>> Address(AddressRequest request) =>
        Apply(user =>
        {
            user.Address = request.Address.Trim();
            return Task.FromResult(IdentityResult.Success);
        });

    [HttpPut("password")]
    public async Task<ActionResult<UserInfo>> Password(ChangePasswordRequest request)
    {
        var user = await CurrentUserAsync();
        if (user is null) return Unauthorized();

        if (string.IsNullOrEmpty(request.CurrentPassword))
            return Fail("Current password is required to set a new password.");
        if (string.IsNullOrEmpty(request.NewPassword))
            return Fail("New password is required.");
        if (request.NewPassword != request.ConfirmPassword)
            return Fail("New passwords do not match.");

        var result = await users.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);
        if (!result.Succeeded)
            return BadRequest(new ErrorResponse(result.Errors.Select(e => e.Description).ToList()));

        return await user.ToInfoAsync(users);
    }

    /// <summary>Inlocuieste poza de profil; cea veche se sterge.</summary>
    [HttpPut("picture")]
    public async Task<ActionResult<UserInfo>> Picture([FromForm] PictureRequest request)
    {
        var user = await CurrentUserAsync();
        if (user is null) return Unauthorized();

        if (request.Image is not { Length: > 0 } image || images.Validate(image) is not null)
            return Fail("Invalid image file. Allowed: jpg, jpeg, png, gif, webp.");

        var newPath = await images.SaveAsync(image, "profile-pictures");
        var oldPath = user.ProfilePicturePath;
        user.ProfilePicturePath = newPath;

        var result = await users.UpdateAsync(user);
        if (!result.Succeeded)
        {
            images.Delete(newPath);
            return BadRequest(new ErrorResponse(result.Errors.Select(e => e.Description).ToList()));
        }

        images.Delete(oldPath);
        return await user.ToInfoAsync(users);
    }

    [HttpDelete("picture")]
    public async Task<ActionResult<UserInfo>> RemovePicture()
    {
        var user = await CurrentUserAsync();
        if (user is null) return Unauthorized();

        var oldPath = user.ProfilePicturePath;
        user.ProfilePicturePath = null;
        await users.UpdateAsync(user);
        images.Delete(oldPath);

        return await user.ToInfoAsync(users);
    }

    private async Task<ActionResult<UserInfo>> Apply(Func<AppUser, Task<IdentityResult>> change)
    {
        var user = await CurrentUserAsync();
        if (user is null) return Unauthorized();

        var result = await change(user);
        if (!result.Succeeded)
            return BadRequest(new ErrorResponse(result.Errors.Select(e => e.Description).ToList()));

        // SetUserName/SetEmail nu salveaza singure
        var saved = await users.UpdateAsync(user);
        if (!saved.Succeeded)
            return BadRequest(new ErrorResponse(saved.Errors.Select(e => e.Description).ToList()));

        return await user.ToInfoAsync(users);
    }

    private async Task<AppUser?> CurrentUserAsync()
    {
        var id = User.FindFirst("sub")?.Value;
        return id is null ? null : await users.FindByIdAsync(id);
    }

    private BadRequestObjectResult Fail(string message) => BadRequest(new ErrorResponse([message]));
}
