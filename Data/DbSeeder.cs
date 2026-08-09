using Microsoft.AspNetCore.Identity;

namespace CRMDental.Web.Data;

public static class DbSeeder
{
    public static async Task SeedAdminUserAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<IdentityUser>>();
        
        var adminEmail = "admin@crmdental.com";
        var adminPassword = "password123";

        var user = await userManager.FindByEmailAsync(adminEmail);
        if (user == null)
        {
            var newAdmin = new IdentityUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                EmailConfirmed = true
            };

            var result = await userManager.CreateAsync(newAdmin, adminPassword);
            if (!result.Succeeded)
            {
                throw new Exception("Could not create default admin user: " + string.Join(", ", result.Errors.Select(e => e.Description)));
            }
        }
    }
}
