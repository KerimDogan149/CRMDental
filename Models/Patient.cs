using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace CRMDental.Web.Models;

[Index(nameof(FirstName))]
[Index(nameof(LastName))]
[Index(nameof(Phone))]
public class Patient
{
    public int Id { get; set; }

    [Required(ErrorMessage = "Lütfen hastanın adını giriniz.")]
    [StringLength(50, MinimumLength = 2, ErrorMessage = "Ad en az 2, en fazla 50 karakter olmalıdır.")]
    [Display(Name = "Ad")]
    public string FirstName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Lütfen hastanın soyadını giriniz.")]
    [StringLength(50, MinimumLength = 2, ErrorMessage = "Soyad en az 2, en fazla 50 karakter olmalıdır.")]
    [Display(Name = "Soyad")]
    public string LastName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Lütfen telefon numarası giriniz.")]
    [StringLength(20)]
    [Display(Name = "Telefon Numarası")]
    public string Phone { get; set; } = string.Empty;

    [StringLength(11, ErrorMessage = "TC Kimlik Numarası 11 haneli olmalıdır.")]
    [Display(Name = "TC Kimlik No")]
    public string? IdentityNumber { get; set; }

    [DataType(DataType.Date)]
    [Display(Name = "Doğum Tarihi")]
    public DateTime? DateOfBirth { get; set; }

    [StringLength(10)]
    [Display(Name = "Cinsiyet")]
    public string? Gender { get; set; }

    [StringLength(1000)]
    [Display(Name = "Genel Not")]
    public string? GeneralNote { get; set; }

    [Display(Name = "Güncellenme Tarihi")]
    public DateTime? UpdatedAt { get; set; }

    public ICollection<PatientNote> Notes { get; set; } = new List<PatientNote>();
    public ICollection<PatientProcedure> Procedures { get; set; } = new List<PatientProcedure>();
    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();

    [Display(Name = "Kayıt Tarihi")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public string FullName => $"{FirstName} {LastName}";
}
