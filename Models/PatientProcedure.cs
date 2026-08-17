using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace CRMDental.Web.Models;

public class PatientProcedure
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int PatientId { get; set; }

    [ForeignKey("PatientId")]
    public Patient? Patient { get; set; }

    public string? ToothNumber { get; set; }

    [Required]
    public string ProcedureName { get; set; } = null!;

    [Required]
    public string Status { get; set; } = "Planned"; // Planned, InProgress, Completed

    public string? Note { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
}
