using System.ComponentModel.DataAnnotations;

namespace CRMDental.Web.Models;

public class ProcedureType
{
    public int Id { get; set; }

    [Required(ErrorMessage = "İşlem türü adı zorunludur.")]
    [StringLength(100, ErrorMessage = "İşlem türü adı en fazla 100 karakter olabilir.")]
    public string Name { get; set; } = null!;
}
