using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace CRMDental.Web.Models;

[Index(nameof(Phone))]
[Index(nameof(IsRead))]
[Index(nameof(IsCalled))]
public class AppointmentRequest
{
    public int Id { get; set; }

    [Required(ErrorMessage = "Adınızı ve soyadınızı girin.")]
    [StringLength(120, MinimumLength = 2)]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Telefon numaranızı girin.")]
    [MinLength(15, ErrorMessage = "Lütfen telefon numaranızı eksiksiz girin.")]
    [StringLength(30)]
    public string Phone { get; set; } = string.Empty;

    [StringLength(60)]
    public string? Treatment { get; set; }

    [StringLength(1000)]
    public string? Message { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.Now;
    
    public bool IsRead { get; set; } = false;
    
    public bool IsCalled { get; set; } = false;
}
