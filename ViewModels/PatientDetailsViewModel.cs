using CRMDental.Web.Models;

namespace CRMDental.Web.ViewModels;

public class PatientDetailsViewModel
{
    public Patient Patient { get; set; } = null!;
    public IEnumerable<ActivityDto> Activities { get; set; } = new List<ActivityDto>();
    public int TotalActivities { get; set; }
    public IEnumerable<ProcedureType> AvailableProcedureTypes { get; set; } = new List<ProcedureType>();
}

public class ActivityDto 
{
    public int Id { get; set; }
    public string ActivityType { get; set; } = null!;
    public string? ProcedureName { get; set; }
    public string? ToothNumber { get; set; }
    public string? ProcedureStatus { get; set; }
    public string? Text { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    
    // Properties for custom Appointment UI
    public DateTime? AppointmentDate { get; set; }
    public string? DoctorName { get; set; }
    public string? AppointmentNotes { get; set; }
    public int? DurationMinutes { get; set; }
    public string? RelatedProcedureName { get; set; }
}
