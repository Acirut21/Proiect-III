using DiyStore.Api.Identity;
using Microsoft.AspNetCore.Identity;

namespace DiyStore.Api.Auth;

public static class UserInfoMapping
{
    public static async Task<UserInfo> ToInfoAsync(this AppUser user, UserManager<AppUser> users)
    {
        var roles = (await users.GetRolesAsync(user)).ToList();
        return new UserInfo(
            user.Id, user.UserName ?? "", user.Email ?? "", user.Address, roles, user.ProfilePicturePath);
    }
}
