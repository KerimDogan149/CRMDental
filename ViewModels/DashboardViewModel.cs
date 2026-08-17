using System;
using System.Collections.Generic;

namespace CRMDental.Web.ViewModels;

public class DashboardViewModel
{
    public int PendingRequests { get; set; }
    public int TodaysAppointments { get; set; }
    public int TotalPatients { get; set; }
    public int ActiveDoctors { get; set; }

    public List<UpcomingAppointmentViewModel> UpcomingAppointments { get; set; } = new();
}

public class UpcomingAppointmentViewModel
{
    public int Id { get; set; }
    public DateTime AppointmentDate { get; set; }
    public TimeSpan AppointmentTime { get; set; }
    public int DurationMinutes { get; set; }
    public int PatientId { get; set; }
    public string PatientName { get; set; } = null!;
    public string DoctorName { get; set; } = null!;
    public string ProcedureName { get; set; } = null!;
    public string Status { get; set; } = null!;
}
