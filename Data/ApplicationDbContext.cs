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
    public DbSet<Patient> Patients { get; set; } = default!;
    public DbSet<PatientNote> PatientNotes { get; set; } = null!;
    public DbSet<PatientProcedure> PatientProcedures { get; set; } = null!;
    public DbSet<ProcedureType> ProcedureTypes { get; set; } = null!;
    public DbSet<Appointment> Appointments { get; set; } = null!;
}
