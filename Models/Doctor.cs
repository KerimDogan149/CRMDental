using System.ComponentModel.DataAnnotations;

namespace CRMDental.Web.Models;

public class Doctor
{
    [Key]
    public int Id { get; set; }

    [Required(ErrorMessage = "Ad alanı zorunludur.")]
    [StringLength(50)]
    public string FirstName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Soyad alanı zorunludur.")]
    [StringLength(50)]
    public string LastName { get; set; } = string.Empty;

    [StringLength(200)]
    public string? WorkingDays { get; set; }

    public bool IsActive { get; set; } = true;
    
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    // Convenience property for UI
    public string FullName => $"{FirstName} {LastName}";

    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
}
