using System.ComponentModel.DataAnnotations;

namespace CRMDental.Web.ViewModels;

public class UserListViewModel
{
    public string Id { get; set; } = null!;
    public string UserName { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Role { get; set; } = null!;
}

public class UserCreateViewModel
{
    [Required(ErrorMessage = "Kullanıcı Adı zorunludur.")]
    [Display(Name = "Kullanıcı Adı")]
    public string UserName { get; set; } = null!;

    [Required(ErrorMessage = "E-Posta adresi zorunludur.")]
    [EmailAddress(ErrorMessage = "Geçerli bir E-Posta adresi giriniz.")]
    [Display(Name = "E-Posta")]
    public string Email { get; set; } = null!;

    [Required(ErrorMessage = "Rol zorunludur.")]
    [Display(Name = "Kullanıcı Rolü")]
    public string Role { get; set; } = null!;

    [Required(ErrorMessage = "Şifre zorunludur.")]
    [StringLength(100, ErrorMessage = "{0} en az {2} karakter uzunluğunda olmalıdır.", MinimumLength = 8)]
    [DataType(DataType.Password)]
    [Display(Name = "Şifre")]
    public string Password { get; set; } = null!;

    [DataType(DataType.Password)]
    [Display(Name = "Şifre Tekrar")]
    [Compare("Password", ErrorMessage = "Şifreler birbiriyle eşleşmiyor.")]
    public string ConfirmPassword { get; set; } = null!;
}

public class UserEditViewModel
{
    public string Id { get; set; } = null!;

    [Required(ErrorMessage = "Kullanıcı Adı zorunludur.")]
    [Display(Name = "Kullanıcı Adı")]
    public string UserName { get; set; } = null!;

    [Required(ErrorMessage = "E-Posta adresi zorunludur.")]
    [EmailAddress(ErrorMessage = "Geçerli bir E-Posta adresi giriniz.")]
    [Display(Name = "E-Posta")]
    public string Email { get; set; } = null!;

    [Required(ErrorMessage = "Rol zorunludur.")]
    [Display(Name = "Kullanıcı Rolü")]
    public string Role { get; set; } = null!;
}

public class UserChangePasswordViewModel
{
    public string Id { get; set; } = null!;

    [Required(ErrorMessage = "Yeni şifre zorunludur.")]
    [StringLength(100, ErrorMessage = "{0} en az {2} karakter uzunluğunda olmalıdır.", MinimumLength = 8)]
    [DataType(DataType.Password)]
    [Display(Name = "Yeni Şifre")]
    public string NewPassword { get; set; } = null!;

    [DataType(DataType.Password)]
    [Display(Name = "Yeni Şifre Tekrar")]
    [Compare("NewPassword", ErrorMessage = "Şifreler birbiriyle eşleşmiyor.")]
    public string ConfirmPassword { get; set; } = null!;
}
