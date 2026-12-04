using DiyStore.Api.Catalog;
using DiyStore.Api.Identity;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace DiyStore.Api.Auth;

[ApiController]
[Route("api/auth")]
public class AuthController(UserManager<AppUser> users, ITokenService tokens, IImageStorage images) : ControllerBase
{
    /// <summary>Creeaza un cont de client si intoarce direct token-ul (utilizatorul ramane autentificat).</summary>
    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register([FromForm] RegisterRequest request)
    {
        var picture = request.ProfilePicture is { Length: > 0 } file ? file : null;
        var problem = picture is null ? null : images.Validate(picture);
        if (problem is not null)
            return BadRequest(new ErrorResponse(["Invalid image file. Allowed: jpg, jpeg, png, gif, webp."]));

        var user = new AppUser
        {
            UserName = request.Username.Trim(),
            Email = request.Email.Trim(),
            Address = request.Address.Trim()
        };

        var created = await users.CreateAsync(user, request.Password);
        if (!created.Succeeded)
            return BadRequest(new ErrorResponse(created.Errors.Select(e => e.Description).ToList()));

        await users.AddToRoleAsync(user, Roles.Customer);

        // Poza se salveaza doar dupa ce contul exista; daca nu merge, contul ramane fara poza
        if (picture is not null)
        {
            user.ProfilePicturePath = await images.SaveAsync(picture, "profile-pictures");
            await users.UpdateAsync(user);
        }

        return Ok(await BuildResponseAsync(user));
    }

    /// <summary>Login cu email sau cu username.</summary>
    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var login = request.Login.Trim();
        var user = await users.FindByEmailAsync(login) ?? await users.FindByNameAsync(login);

        if (user is null || !await users.CheckPasswordAsync(user, request.Password))
            return Unauthorized(new ErrorResponse(["Invalid email or password."]));

        return Ok(await BuildResponseAsync(user));
    }

    /// <summary>Datele utilizatorului curent, pe baza token-ului.</summary>
    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserInfo>> Me()
    {
        var id = User.FindFirst("sub")?.Value;
        var user = id is null ? null : await users.FindByIdAsync(id);
        if (user is null)
            return Unauthorized();

        return Ok(await BuildUserInfoAsync(user));
    }

    private async Task<AuthResponse> BuildResponseAsync(AppUser user)
    {
        var info = await BuildUserInfoAsync(user);
        var (token, expiresAt) = tokens.Create(user, info.Roles);
        return new AuthResponse(token, expiresAt, info);
    }

    private async Task<UserInfo> BuildUserInfoAsync(AppUser user) => await user.ToInfoAsync(users);
}
