using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using CRMDental.Web.Models;
using Microsoft.AspNetCore.Identity;

namespace CRMDental.Web.Data;

public class ApplicationDbContext : IdentityDbContext<IdentityUser>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<AppointmentRequest> AppointmentRequests { get; set; } = default!;
    public DbSet<Doctor> Doctors { get; set; } = default!;
}
