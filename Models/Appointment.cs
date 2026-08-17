using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace CRMDental.Web.Models;

[Index(nameof(AppointmentDate))]
[Index(nameof(Status))]
public class Appointment
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int PatientId { get; set; }

    [ForeignKey("PatientId")]
    public Patient? Patient { get; set; }

    [Required]
    public int DoctorId { get; set; }

    [ForeignKey("DoctorId")]
    public Doctor? Doctor { get; set; }

    public int? PatientProcedureId { get; set; }

    [ForeignKey("PatientProcedureId")]
    public PatientProcedure? PatientProcedure { get; set; }

    [Required(ErrorMessage = "Randevu tarihi ve saati zorunludur.")]
    public DateTime AppointmentDate { get; set; }

    [NotMapped]
    [Required(ErrorMessage = "Randevu tarihi zorunludur.")]
    public DateTime AppointmentDatePart { get; set; }

    [NotMapped]
    [Required(ErrorMessage = "Randevu saati zorunludur.")]
    public TimeSpan AppointmentTimePart { get; set; }

    [Required]
    public int DurationMinutes { get; set; } = 30;

    [Required]
    [StringLength(50)]
    public string Status { get; set; } = "Scheduled"; // Scheduled, Completed, Cancelled, No-Show

    [StringLength(1000)]
    public string? Notes { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
