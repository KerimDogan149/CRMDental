using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using CRMDental.Web.Data;
using CRMDental.Web.ViewModels;

namespace CRMDental.Web.Areas.Admin.Controllers;

[Area("Admin")]
[Authorize]
public class DashboardController : Controller
{
    private readonly ApplicationDbContext _context;

    public DashboardController(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<IActionResult> Index()
    {
        var today = DateTime.Today;

        var pendingRequests = await _context.AppointmentRequests
            .AsNoTracking()
            .Where(r => r.IsRead == false)
            .CountAsync();

        var tomorrow = today.AddDays(1);
        var todaysAppointments = await _context.Appointments
            .AsNoTracking()
            .Where(a => a.AppointmentDate >= today && a.AppointmentDate < tomorrow)
            .CountAsync();

        var totalPatients = await _context.Patients.AsNoTracking().CountAsync();
        
        var activeDoctors = await _context.Doctors.AsNoTracking().CountAsync();

        var upcomingAppointments = await _context.Appointments
            .AsNoTracking()
            .Include(a => a.Patient)
            .Include(a => a.Doctor)
            .Include(a => a.PatientProcedure)
            .Where(a => a.AppointmentDate >= today && a.Status == "Scheduled")
            .OrderBy(a => a.AppointmentDate)
            .Take(5)
            .Select(a => new UpcomingAppointmentViewModel
            {
                Id = a.Id,
                AppointmentDate = a.AppointmentDate,
                AppointmentTime = a.AppointmentDate.TimeOfDay,
                DurationMinutes = a.DurationMinutes,
                PatientId = a.PatientId,
                PatientName = a.Patient!.FirstName + " " + a.Patient.LastName,
                DoctorName = a.Doctor!.FirstName + " " + a.Doctor.LastName,
                ProcedureName = a.PatientProcedure != null ? a.PatientProcedure.ProcedureName : "Genel Muayene",
                Status = a.Status
            })
            .ToListAsync();

        var model = new DashboardViewModel
        {
            PendingRequests = pendingRequests,
            TodaysAppointments = todaysAppointments,
            TotalPatients = totalPatients,
            ActiveDoctors = activeDoctors,
            UpcomingAppointments = upcomingAppointments
        };

        return View(model);
    }
}
