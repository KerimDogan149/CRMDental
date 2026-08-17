using CRMDental.Web.Repositories;
using CRMDental.Web.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CRMDental.Web.Areas.Admin.Controllers;

[Area("Admin")]
[Authorize]
public class PatientsController : Controller
{
    private readonly IRepository<Patient> _repository;
    private readonly IRepository<PatientNote> _noteRepository;
    private readonly IRepository<PatientProcedure> _procedureRepository;
    private readonly IRepository<ProcedureType> _procedureTypeRepository;
    private readonly IRepository<Appointment> _appointmentRepository;

    public PatientsController(IRepository<Patient> repository, IRepository<PatientNote> noteRepository, IRepository<PatientProcedure> procedureRepository, IRepository<ProcedureType> procedureTypeRepository, IRepository<Appointment> appointmentRepository)
    {
        _repository = repository;
        _noteRepository = noteRepository;
        _procedureRepository = procedureRepository;
        _procedureTypeRepository = procedureTypeRepository;
        _appointmentRepository = appointmentRepository;
    }

    // GET: Admin/Patients
    public async Task<IActionResult> Index(string? searchName, string? searchPhone, int page = 1)
    {
        int pageSize = 20;
        
        ViewData["SearchName"] = searchName;
        ViewData["SearchPhone"] = searchPhone;

        var allStats = await _repository.Query()
            .GroupBy(x => 1)
            .Select(g => new {
                Total = g.Count()
            })
            .FirstOrDefaultAsync();

        ViewBag.TotalCount = allStats?.Total ?? 0;

        var query = _repository.Query().AsNoTracking();

        if (!string.IsNullOrWhiteSpace(searchName))
        {
            var searchTerms = searchName.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
            foreach (var term in searchTerms)
            {
                query = query.Where(p => p.FirstName.Contains(term) || p.LastName.Contains(term));
            }
        }

        if (!string.IsNullOrWhiteSpace(searchPhone))
        {
            query = query.Where(p => p.Phone.Contains(searchPhone));
        }

        query = query.OrderByDescending(p => p.CreatedAt);

        var totalRecords = await query.CountAsync();
        var totalPages = (int)Math.Ceiling(totalRecords / (double)pageSize);
        page = Math.Max(1, Math.Min(page, Math.Max(1, totalPages)));

        var items = await query.Skip((page - 1) * pageSize).Take(pageSize).Select(p => new CRMDental.Web.ViewModels.PatientListDto {
            Id = p.Id,
            FirstName = p.FirstName,
            LastName = p.LastName,
            Phone = p.Phone,
            Gender = p.Gender,
            DateOfBirth = p.DateOfBirth,
            IdentityNumber = p.IdentityNumber,
            CreatedAt = p.CreatedAt
        }).ToListAsync();

        ViewBag.CurrentPage = page;
        ViewBag.TotalPages = totalPages;

        return View(items);
    }

    // GET: Admin/Patients/Details/5
    public async Task<IActionResult> Details(int id)
    {
        var patient = await _repository.GetByIdAsync(id);
        if (patient == null) return NotFound();

        var notesResult = await _noteRepository.GetPagedAsync(1, 20, a => a.PatientId == id, q => q.OrderByDescending(x => x.UpdatedAt ?? x.CreatedAt));
        var proceduresResult = await _procedureRepository.GetPagedAsync(1, 20, a => a.PatientId == id, q => q.OrderByDescending(x => x.UpdatedAt ?? x.CreatedAt));
        var appointmentsResult = await _appointmentRepository.GetPagedAsync(1, 20, a => a.PatientId == id, q => q.OrderByDescending(x => x.UpdatedAt), "PatientProcedure,Doctor");

        var tzTurkey = TimeZoneInfo.FindSystemTimeZoneById("Turkey Standard Time");
        
        var combined = notesResult.Items.Select(n => new CRMDental.Web.ViewModels.ActivityDto {
            Id = n.Id,
            ActivityType = "Note",
            Text = n.Text,
            CreatedAt = TimeZoneInfo.ConvertTimeFromUtc(n.CreatedAt, tzTurkey),
            UpdatedAt = n.UpdatedAt.HasValue && n.UpdatedAt.Value.Subtract(n.CreatedAt).TotalSeconds > 1 ? TimeZoneInfo.ConvertTimeFromUtc(n.UpdatedAt.Value, tzTurkey) : null
        }).Concat(proceduresResult.Items.Select(p => new CRMDental.Web.ViewModels.ActivityDto {
            Id = p.Id,
            ActivityType = "Procedure",
            ProcedureName = p.ProcedureName,
            ToothNumber = p.ToothNumber,
            ProcedureStatus = p.Status,
            Text = p.Note,
            CreatedAt = TimeZoneInfo.ConvertTimeFromUtc(p.CreatedAt, tzTurkey),
            UpdatedAt = p.UpdatedAt.HasValue && p.UpdatedAt.Value.Subtract(p.CreatedAt).TotalSeconds > 1 ? TimeZoneInfo.ConvertTimeFromUtc(p.UpdatedAt.Value, tzTurkey) : null
        })).Concat(appointmentsResult.Items.Select(a => new CRMDental.Web.ViewModels.ActivityDto {
            Id = a.Id,
            ActivityType = "Appointment",
            ProcedureName = "Randevu",
            ProcedureStatus = a.Status,
            AppointmentDate = a.AppointmentDate,
            DoctorName = a.Doctor != null ? a.Doctor.FirstName + " " + a.Doctor.LastName : "Belirtilmedi",
            DurationMinutes = a.DurationMinutes,
            AppointmentNotes = a.Notes,
            RelatedProcedureName = a.PatientProcedure != null ? (string.IsNullOrEmpty(a.PatientProcedure.ToothNumber) ? "Tüm Ağız" : $"Diş {a.PatientProcedure.ToothNumber}") + " - " + a.PatientProcedure.ProcedureName : "İşlem Planlanmadı",
            CreatedAt = TimeZoneInfo.ConvertTimeFromUtc(a.CreatedAt, tzTurkey),
            UpdatedAt = Math.Abs(a.UpdatedAt.Subtract(a.CreatedAt).TotalSeconds) > 1 ? TimeZoneInfo.ConvertTimeFromUtc(a.UpdatedAt, tzTurkey) : null
        })).OrderByDescending(x => x.UpdatedAt ?? x.CreatedAt).Take(20).ToList();

        var viewModel = new CRMDental.Web.ViewModels.PatientDetailsViewModel
        {
            Patient = patient,
            Activities = combined,
            TotalActivities = notesResult.TotalCount + proceduresResult.TotalCount + appointmentsResult.TotalCount,
            AvailableProcedureTypes = await _procedureTypeRepository.GetAllAsync(orderBy: q => q.OrderBy(pt => pt.Name))
        };

        return View(viewModel);
    }

    // GET: Admin/Patients/LoadMoreActivities
    [HttpGet]
    public async Task<IActionResult> LoadMoreActivities(int patientId, int page)
    {
        var notesResult = await _noteRepository.GetPagedAsync(page, 20, a => a.PatientId == patientId, q => q.OrderByDescending(x => x.UpdatedAt ?? x.CreatedAt));
        var proceduresResult = await _procedureRepository.GetPagedAsync(page, 20, a => a.PatientId == patientId, q => q.OrderByDescending(x => x.UpdatedAt ?? x.CreatedAt));
        var appointmentsResult = await _appointmentRepository.GetPagedAsync(page, 20, a => a.PatientId == patientId, q => q.OrderByDescending(x => x.UpdatedAt), "PatientProcedure,Doctor");

        var tzTurkey = TimeZoneInfo.FindSystemTimeZoneById("Turkey Standard Time");

        var combined = notesResult.Items.Select(n => new CRMDental.Web.ViewModels.ActivityDto {
            Id = n.Id,
            ActivityType = "Note",
            Text = n.Text,
            CreatedAt = TimeZoneInfo.ConvertTimeFromUtc(n.CreatedAt, tzTurkey),
            UpdatedAt = n.UpdatedAt.HasValue && n.UpdatedAt.Value.Subtract(n.CreatedAt).TotalSeconds > 1 ? TimeZoneInfo.ConvertTimeFromUtc(n.UpdatedAt.Value, tzTurkey) : null
        }).Concat(proceduresResult.Items.Select(p => new CRMDental.Web.ViewModels.ActivityDto {
            Id = p.Id,
            ActivityType = "Procedure",
            ProcedureName = p.ProcedureName,
            ToothNumber = p.ToothNumber,
            ProcedureStatus = p.Status,
            Text = p.Note,
            CreatedAt = TimeZoneInfo.ConvertTimeFromUtc(p.CreatedAt, tzTurkey),
            UpdatedAt = p.UpdatedAt.HasValue && p.UpdatedAt.Value.Subtract(p.CreatedAt).TotalSeconds > 1 ? TimeZoneInfo.ConvertTimeFromUtc(p.UpdatedAt.Value, tzTurkey) : null
        })).Concat(appointmentsResult.Items.Select(a => new CRMDental.Web.ViewModels.ActivityDto {
            Id = a.Id,
            ActivityType = "Appointment",
            ProcedureName = "Randevu",
            ProcedureStatus = a.Status,
            AppointmentDate = a.AppointmentDate,
            DoctorName = a.Doctor != null ? a.Doctor.FirstName + " " + a.Doctor.LastName : "Belirtilmedi",
            DurationMinutes = a.DurationMinutes,
            AppointmentNotes = a.Notes,
            RelatedProcedureName = a.PatientProcedure != null ? (string.IsNullOrEmpty(a.PatientProcedure.ToothNumber) ? "Tüm Ağız" : $"Diş {a.PatientProcedure.ToothNumber}") + " - " + a.PatientProcedure.ProcedureName : "İşlem Planlanmadı",
            CreatedAt = TimeZoneInfo.ConvertTimeFromUtc(a.CreatedAt, tzTurkey),
            UpdatedAt = Math.Abs(a.UpdatedAt.Subtract(a.CreatedAt).TotalSeconds) > 1 ? TimeZoneInfo.ConvertTimeFromUtc(a.UpdatedAt, tzTurkey) : null
        })).OrderByDescending(x => x.UpdatedAt ?? x.CreatedAt).Take(20).ToList();

        return Json(new { 
            items = combined, 
            hasMore = (page * 20) < (notesResult.TotalCount + proceduresResult.TotalCount + appointmentsResult.TotalCount)
        });
    }

    // POST: Admin/Patients/AddNote
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> AddNote(int patientId, string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return RedirectToAction(nameof(Details), new { id = patientId });

        var note = new PatientNote
        {
            PatientId = patientId,
            Text = text,
            CreatedAt = DateTime.UtcNow
        };

        await _noteRepository.AddAsync(note);
        TempData["SuccessMessage"] = "Not başarıyla eklendi.";
        return RedirectToAction(nameof(Details), new { id = patientId });
    }

    // POST: Admin/Patients/AddProcedure
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> AddProcedure(int patientId, string procedureName, string? toothNumber, string procedureStatus, string? text)
    {
        var procedure = new PatientProcedure
        {
            PatientId = patientId,
            ProcedureName = procedureName,
            ToothNumber = toothNumber,
            Status = procedureStatus,
            Note = text,
            CreatedAt = DateTime.UtcNow
        };

        await _procedureRepository.AddAsync(procedure);
        TempData["SuccessMessage"] = "İşlem başarıyla eklendi.";
        return RedirectToAction(nameof(Details), new { id = patientId });
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> DeleteProcedure(int patientId, int procedureId)
    {
        var procedure = await _procedureRepository.GetByIdAsync(procedureId);
        if (procedure != null && procedure.PatientId == patientId)
        {
            await _procedureRepository.DeleteAsync(procedureId);
            if (Request.Headers["X-Requested-With"] == "XMLHttpRequest")
                return Json(new { success = true, message = "İşlem başarıyla silindi." });
            TempData["SuccessMessage"] = "İşlem başarıyla silindi.";
        }
        if (Request.Headers["X-Requested-With"] == "XMLHttpRequest")
            return Json(new { success = false, message = "Hata oluştu." });
        return RedirectToAction(nameof(Details), new { id = patientId });
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> DeleteNote(int patientId, int noteId)
    {
        var note = await _noteRepository.GetByIdAsync(noteId);
        if (note != null && note.PatientId == patientId)
        {
            await _noteRepository.DeleteAsync(noteId);
            if (Request.Headers["X-Requested-With"] == "XMLHttpRequest")
                return Json(new { success = true, message = "Not başarıyla silindi." });
            TempData["SuccessMessage"] = "Not başarıyla silindi.";
        }
        if (Request.Headers["X-Requested-With"] == "XMLHttpRequest")
            return Json(new { success = false, message = "Hata oluştu." });
        return RedirectToAction(nameof(Details), new { id = patientId });
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> EditProcedure(int patientId, int procedureId, string procedureStatus, string? text)
    {
        var procedure = await _procedureRepository.GetByIdAsync(procedureId);
        if (procedure != null && procedure.PatientId == patientId)
        {
            procedure.Status = procedureStatus;
            procedure.Note = text;
            procedure.UpdatedAt = DateTime.UtcNow;
            await _procedureRepository.UpdateAsync(procedure);
            if (Request.Headers["X-Requested-With"] == "XMLHttpRequest")
                return Json(new { success = true, message = "İşlem başarıyla güncellendi.", updatedStatus = procedureStatus, updatedText = text, updatedAt = procedure.UpdatedAt });
            TempData["SuccessMessage"] = "İşlem başarıyla güncellendi.";
        }
        if (Request.Headers["X-Requested-With"] == "XMLHttpRequest")
            return Json(new { success = false, message = "Hata oluştu." });
        return RedirectToAction(nameof(Details), new { id = patientId });
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> EditNote(int patientId, int noteId, string text)
    {
        var note = await _noteRepository.GetByIdAsync(noteId);
        if (note != null && note.PatientId == patientId)
        {
            note.Text = text;
            note.UpdatedAt = DateTime.UtcNow;
            await _noteRepository.UpdateAsync(note);
            if (Request.Headers["X-Requested-With"] == "XMLHttpRequest")
                return Json(new { success = true, message = "Not başarıyla güncellendi.", updatedText = text, updatedAt = note.UpdatedAt });
            TempData["SuccessMessage"] = "Not başarıyla güncellendi.";
        }
        if (Request.Headers["X-Requested-With"] == "XMLHttpRequest")
            return Json(new { success = false, message = "Hata oluştu." });
        return RedirectToAction(nameof(Details), new { id = patientId });
    }

    // GET: Admin/Patients/Create
    public IActionResult Create()
    {
        return View();
    }

    // POST: Admin/Patients/Create
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create([Bind("FirstName,LastName,Phone,IdentityNumber,DateOfBirth,Gender,GeneralNote")] Patient patient)
    {
        if (ModelState.IsValid)
        {
            patient.CreatedAt = DateTime.UtcNow;
            await _repository.AddAsync(patient);
            TempData["SuccessMessage"] = $"{patient.FullName} başarıyla eklendi.";
            return RedirectToAction(nameof(Index));
        }
        TempData["ErrorMessage"] = "Lütfen formdaki hataları kontrol ediniz.";
        return View(patient);
    }

    // GET: Admin/Patients/Edit/5
    public async Task<IActionResult> Edit(int? id)
    {
        if (id == null)
        {
            return NotFound();
        }

        var patient = await _repository.GetByIdAsync(id);
        if (patient == null)
        {
            return NotFound();
        }
        return View(patient);
    }

    // POST: Admin/Patients/Edit/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Edit(int id, [Bind("Id,FirstName,LastName,Phone,IdentityNumber,DateOfBirth,Gender,GeneralNote")] Patient patient)
    {
        if (id != patient.Id)
        {
            return NotFound();
        }

        if (ModelState.IsValid)
        {
            try
            {
                var existingPatient = await _repository.GetByIdAsync(id);
                if (existingPatient == null) return NotFound();

                existingPatient.FirstName = patient.FirstName;
                existingPatient.LastName = patient.LastName;
                existingPatient.Phone = patient.Phone;
                existingPatient.IdentityNumber = patient.IdentityNumber;
                existingPatient.DateOfBirth = patient.DateOfBirth;
                existingPatient.Gender = patient.Gender;
                existingPatient.GeneralNote = patient.GeneralNote;

                await _repository.UpdateAsync(existingPatient);
            }
            catch (DbUpdateConcurrencyException)
            {
                var exists = await _repository.GetByIdAsync(patient.Id) != null;
                if (!exists)
                {
                    return NotFound();
                }
                else
                {
                    throw;
                }
            }
            TempData["SuccessMessage"] = $"{patient.FullName} bilgileri başarıyla güncellendi.";
            return RedirectToAction(nameof(Index));
        }
        TempData["ErrorMessage"] = "Lütfen formdaki hataları kontrol ediniz.";
        return View(patient);
    }

    // POST: Admin/Patients/Delete/5
    [HttpPost, ActionName("Delete")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> DeleteConfirmed(int id)
    {
        var patient = await _repository.GetByIdAsync(id);
        if (patient != null)
        {
            await _repository.DeleteAsync(patient);
            TempData["SuccessMessage"] = $"{patient.FullName} sistemden başarıyla silindi.";
        }
        
        return RedirectToAction(nameof(Index));
    }
}
