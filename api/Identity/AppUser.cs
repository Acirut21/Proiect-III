using Microsoft.AspNetCore.Identity;

namespace DiyStore.Api.Identity;

public class AppUser : IdentityUser
{
    /// <summary>Adresa de livrare completata la inregistrare.</summary>
    public string Address { get; set; } = "";

    /// <summary>Poza de profil, relativa la wwwroot/images (ex. "profile-pictures/ab12.jpg"); null daca nu are.</summary>
    public string? ProfilePicturePath { get; set; }
}

public static class Roles
{
    public const string Admin = "Admin";
    public const string Customer = "Customer";
}
