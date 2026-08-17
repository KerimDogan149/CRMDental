using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Rendering;
using CRMDental.Web.Models;
using CRMDental.Web.Repositories;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

namespace CRMDental.Web.Areas.Admin.Controllers;

[Area("Admin")]
public class AppointmentsController : Controller
{
    private readonly IRepository<Appointment> _appointmentRepository;
    private readonly IRepository<Patient> _patientRepository;
    private readonly IRepository<Doctor> _doctorRepository;
    private readonly IRepository<PatientProcedure> _procedureRepository;

    public AppointmentsController(
        IRepository<Appointment> appointmentRepository,
        IRepository<Patient> patientRepository,
        IRepository<Doctor> doctorRepository,
        IRepository<PatientProcedure> procedureRepository)
    {
        _appointmentRepository = appointmentRepository;
        _patientRepository = patientRepository;
        _doctorRepository = doctorRepository;
        _procedureRepository = procedureRepository;
    }

    public async Task<IActionResult> Index(string? searchPatient = null, List<int>? searchDoctorIds = null, string filterStatus = "all", DateTime? filterDate = null, int page = 1)
    {
        ViewBag.Doctors = await _doctorRepository.Query().AsNoTracking().ToListAsync(); // Dropdown için hekim listesi
        
        var query = _appointmentRepository.Query()
            .AsNoTracking()
            .Include(a => a.Patient)
            .Include(a => a.Doctor)
            .Include(a => a.PatientProcedure)
            .AsQueryable();

        // Apply filters
        if (!string.IsNullOrWhiteSpace(searchPatient))
        {
            var lowerSearch = searchPatient.ToLower();
            query = query.Where(a => a.Patient != null && (a.Patient.FirstName.Contains(lowerSearch) || a.Patient.LastName.Contains(lowerSearch)));
        }
        
        if (searchDoctorIds != null && searchDoctorIds.Any())
        {
            query = query.Where(a => searchDoctorIds.Contains(a.DoctorId));
        }

        if (filterStatus != "all")
        {
            if (filterStatus == "Cancelled")
            {
                query = query.Where(a => a.Status == "Cancelled" || a.Status == "No-Show");
            }
            else
            {
                query = query.Where(a => a.Status == filterStatus);
            }
        }

        if (filterDate.HasValue)
        {
            query = query.Where(a => a.AppointmentDate.Date == filterDate.Value.Date);
        }

        // Stats after filtering
        var stats = await query.GroupBy(x => 1).Select(g => new {
            Total = g.Count(),
            ScheduledCount = g.Count(a => a.Status == "Scheduled"),
            CompletedCount = g.Count(a => a.Status == "Completed"),
            CancelledCount = g.Count(a => a.Status == "Cancelled" || a.Status == "No-Show")
        }).FirstOrDefaultAsync();

        ViewBag.TotalCount = stats?.Total ?? 0;
        ViewBag.ScheduledCount = stats?.ScheduledCount ?? 0;
        ViewBag.CompletedCount = stats?.CompletedCount ?? 0;
        ViewBag.CancelledCount = stats?.CancelledCount ?? 0;

        // Mantıksal Sıralama (Clinic Logical Sorting):
        // 1. Önce "Planlandı" (Scheduled) olan aktif randevular gelsin. (Grup 0)
        // 2. Sonra "Tamamlandı", "İptal Edildi", "Gelmedi" gibi bitmiş/kapanmış randevular gelsin. (Grup 1)
        // 3. Kendi içlerinde ise tarihe göre eskiden yeniye (yaklaşanlar en üstte) sıralansın.
        query = query.OrderBy(a => (a.Status == "Scheduled") ? 0 : 1)
                     .ThenByDescending(a => a.AppointmentDate);

        int pageSize = 20;
        int totalItems = ViewBag.TotalCount;
        int totalPages = (int)Math.Ceiling(totalItems / (double)pageSize);
        int pageNumber = page < 1 ? 1 : page;

        var pagedAppointments = await query.Skip((pageNumber - 1) * pageSize).Take(pageSize).Select(a => new CRMDental.Web.ViewModels.AppointmentListDto {
            Id = a.Id,
            PatientId = a.PatientId,
            PatientName = a.Patient != null ? a.Patient.FirstName + " " + a.Patient.LastName : "",
            PatientPhone = a.Patient != null ? a.Patient.Phone : "",
            DoctorId = a.DoctorId,
            DoctorName = a.Doctor != null ? a.Doctor.FirstName + " " + a.Doctor.LastName : "",
            PatientProcedureId = a.PatientProcedureId,
            ProcedureName = a.PatientProcedure != null ? a.PatientProcedure.ProcedureName : "",
            AppointmentDate = a.AppointmentDate,
            DurationMinutes = a.DurationMinutes,
            Status = a.Status
        }).ToListAsync();

        ViewBag.CurrentPage = pageNumber;
        ViewBag.TotalPages = totalPages;
        ViewBag.SearchPatient = searchPatient;
        ViewBag.SearchDoctorIds = searchDoctorIds ?? new List<int>();
        ViewBag.FilterStatus = filterStatus;
        ViewBag.FilterDate = filterDate?.ToString("yyyy-MM-dd");
        ViewBag.CurrentPage = pageNumber;
        ViewBag.TotalPages = totalPages;

        return View(pagedAppointments);
    }

    public async Task<IActionResult> Calendar()
    {
        ViewBag.Doctors = await _doctorRepository.GetAllAsync();
        return View();
    }

    [HttpGet]
    public async Task<IActionResult> GetAppointments(DateTime start, DateTime end, int? doctorId, string? status)
    {
        var appointments = await _appointmentRepository.GetAllAsync();
        var patients = await _patientRepository.GetAllAsync();
        var doctors = await _doctorRepository.GetAllAsync();
        var procedures = await _procedureRepository.GetAllAsync();
        
        var filtered = appointments
            .Where(a => a.AppointmentDate >= start && a.AppointmentDate <= end);

        if (doctorId.HasValue && doctorId.Value > 0)
        {
            filtered = filtered.Where(a => a.DoctorId == doctorId.Value);
        }

        if (!string.IsNullOrEmpty(status) && status != "all")
        {
            filtered = filtered.Where(a => a.Status == status);
        }

        var events = filtered.ToList().Select(a => {
            var p = patients.FirstOrDefault(x => x.Id == a.PatientId);
            var d = doctors.FirstOrDefault(x => x.Id == a.DoctorId);
            var proc = procedures.FirstOrDefault(x => x.Id == a.PatientProcedureId);
            
            return new {
                id = a.Id,
                title = $"{p?.FullName} - {d?.FullName}",
                start = a.AppointmentDate.ToString("yyyy-MM-ddTHH:mm:ss"),
                end = a.AppointmentDate.AddMinutes(a.DurationMinutes).ToString("yyyy-MM-ddTHH:mm:ss"),
                url = $"/Admin/Patients/Details/{a.PatientId}",
                className = GetStatusClass(a.Status),
                doctorName = d?.FullName,
                patientName = p?.FullName,
                procedureName = proc?.ProcedureName,
                timeString = a.AppointmentDate.ToString("HH:mm"),
                endTimeString = a.AppointmentDate.AddMinutes(a.DurationMinutes).ToString("HH:mm"),
                status = a.Status
            };
        });

        return Json(events);
    }

    private string GetStatusClass(string status)
    {
        return status switch
        {
            "Scheduled" => "bg-primary text-white",
            "Completed" => "bg-success text-white",
            "InProgress" => "bg-warning text-dark",
            "Cancelled" => "bg-danger text-white",
            "No-Show" => "bg-secondary text-white",
            _ => "bg-info text-white"
        };
    }

    [HttpGet]
    public async Task<IActionResult> GetPatientProcedures(int patientId)
    {
        var procedures = await _procedureRepository.GetAllAsync();
        var activeProcedures = procedures
            .Where(p => p.PatientId == patientId && (p.Status == "Planned" || p.Status == "InProgress"))
            .Select(p => new {
                id = p.Id,
                text = string.IsNullOrEmpty(p.ToothNumber) 
                    ? $"Tüm Ağız - {p.ProcedureName} ({(p.Status == "Planned" ? "Planlandı" : p.Status == "InProgress" ? "Devam Ediyor" : p.Status)})" 
                    : $"Diş {p.ToothNumber} - {p.ProcedureName} ({(p.Status == "Planned" ? "Planlandı" : p.Status == "InProgress" ? "Devam Ediyor" : p.Status)})"
            })
            .ToList();

        return Json(activeProcedures);
    }

    [HttpGet]
    public async Task<IActionResult> GetDoctorWorkingDays(int doctorId)
    {
        var doctor = await _doctorRepository.GetByIdAsync(doctorId);
        if (doctor != null)
        {
            return Json(new { workingDays = doctor.WorkingDays });
        }
        return Json(new { workingDays = "" });
    }

    [HttpGet]
    public async Task<IActionResult> GetDoctorAppointmentsOnDate(int doctorId, DateTime date)
    {
        var allAppointments = await _appointmentRepository.GetAllAsync();
        var patients = await _patientRepository.GetAllAsync();

        var dailyAppointments = allAppointments
            .Where(a => a.DoctorId == doctorId && a.AppointmentDate.Date == date.Date && a.Status != "Cancelled" && a.Status != "No-Show")
            .OrderBy(a => a.AppointmentDate)
            .Select(a => {
                var patient = patients.FirstOrDefault(p => p.Id == a.PatientId);
                return new {
                    id = a.Id,
                    startTime = a.AppointmentDate.ToString("HH:mm"),
                    endTime = a.AppointmentDate.AddMinutes(a.DurationMinutes).ToString("HH:mm"),
                    patientName = patient != null ? patient.FullName : "Bilinmeyen",
                    status = a.Status
                };
            })
            .ToList();

        return Json(dailyAppointments);
    }

    [HttpGet]
    public async Task<IActionResult> Create(int? patientId)
    {
        await PopulateDropdowns(patientId.HasValue ? new Appointment { PatientId = patientId.Value } : null);
        var tzTurkey = TimeZoneInfo.FindSystemTimeZoneById("Turkey Standard Time");
        var nowTurkey = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, tzTurkey);
        
        var model = new Appointment { 
            AppointmentDatePart = nowTurkey.Date,
            AppointmentTimePart = new TimeSpan(nowTurkey.Hour + 1, 0, 0),
            DurationMinutes = 30 
        };

        if (patientId.HasValue)
        {
            model.PatientId = patientId.Value;
        }

        return View(model);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create(Appointment model, [FromQuery] int? patientId)
    {
        // Combine Date and Time before validation
        model.AppointmentDate = model.AppointmentDatePart.Add(model.AppointmentTimePart);

        if (ModelState.IsValid)
        {
            if (await ValidateAppointment(model))
            {
                await _appointmentRepository.AddAsync(model);
                TempData["SuccessMessage"] = "Randevu başarıyla oluşturuldu.";
                
                if (patientId.HasValue)
                {
                    return RedirectToAction("Details", "Patients", new { id = patientId.Value });
                }
                
                return RedirectToAction(nameof(Index));
            }
        }
        await PopulateDropdowns(model);
        return View(model);
    }

    public async Task<IActionResult> Edit(int id)
    {
        var model = await _appointmentRepository.GetByIdAsync(id);
        if (model == null) return NotFound();

        model.AppointmentDatePart = model.AppointmentDate.Date;
        model.AppointmentTimePart = model.AppointmentDate.TimeOfDay;

        await PopulateDropdowns(model);
        return View(model);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Edit(int id, Appointment model, [FromQuery] bool fromDetails = false)
    {
        if (id != model.Id) return NotFound();

        // Combine Date and Time before validation
        model.AppointmentDate = model.AppointmentDatePart.Add(model.AppointmentTimePart);

        var existing = await _appointmentRepository.GetByIdAsync(id);
        if (existing == null) return NotFound();

        var doctor = await _doctorRepository.GetByIdAsync(model.DoctorId);
        if (doctor != null && !doctor.IsActive)
        {
            if (existing.AppointmentDate != model.AppointmentDate || existing.DurationMinutes != model.DurationMinutes)
            {
                var popupErrors = new List<string> { $"Dr. {doctor.FullName} pasif durumda olduğu için randevunun tarihi veya saati değiştirilemez. Sadece durumu (İptal/Tamamlandı) güncellenebilir." };
                TempData["ValidationPopupErrors"] = System.Text.Json.JsonSerializer.Serialize(popupErrors);
                await PopulateDropdowns(model);
                return View(model);
            }
        }

        if (ModelState.IsValid)
        {
            if (await ValidateAppointment(model, true))
            {
                // existing was fetched above, just use it
                existing.PatientId = model.PatientId;
                existing.DoctorId = model.DoctorId;
                existing.PatientProcedureId = model.PatientProcedureId;
                existing.AppointmentDate = model.AppointmentDate;
                existing.DurationMinutes = model.DurationMinutes;
                existing.Status = model.Status;
                existing.Notes = model.Notes;
                existing.UpdatedAt = DateTime.UtcNow;

                await _appointmentRepository.UpdateAsync(existing);
                TempData["SuccessMessage"] = "Randevu başarıyla güncellendi.";
                
                if (fromDetails)
                {
                    return RedirectToAction("Details", "Patients", new { id = model.PatientId });
                }
                
                return RedirectToAction(nameof(Index));
            }
        }
        await PopulateDropdowns(model);
        return View(model);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Delete(int id, [FromQuery] bool fromDetails = false)
    {
        var existing = await _appointmentRepository.GetByIdAsync(id);
        if (existing != null)
        {
            var patientId = existing.PatientId;
            await _appointmentRepository.DeleteAsync(id);
            TempData["SuccessMessage"] = "Randevu başarıyla silindi.";
            
            if (fromDetails)
            {
                return RedirectToAction("Details", "Patients", new { id = patientId });
            }
        }
        else
        {
            TempData["ErrorMessage"] = "Randevu bulunamadı.";
        }
        
        return RedirectToAction(nameof(Index));
    }

    private async Task PopulateDropdowns(Appointment? model = null)
    {
        var patients = await _patientRepository.GetAllAsync();
        var allDoctors = await _doctorRepository.GetAllAsync();

        // Sadece aktif hekimleri listele
        var activeDoctors = allDoctors.Where(d => d.IsActive).ToList();

        // Eğer mevcut bir randevu düzenleniyorsa ve hekim pasif duruma düşmüşse,
        // o hekimi de listeye ekle ki dropdown'da seçili gelsin ve hata vermesin.
        if (model != null && model.DoctorId > 0 && !activeDoctors.Any(d => d.Id == model.DoctorId))
        {
            var currentDoctor = allDoctors.FirstOrDefault(d => d.Id == model.DoctorId);
            if (currentDoctor != null)
            {
                activeDoctors.Add(currentDoctor);
            }
        }

        ViewBag.Patients = new SelectList(patients, "Id", "FullName", model?.PatientId);
        ViewBag.Doctors = new SelectList(activeDoctors.OrderBy(d => d.FullName), "Id", "FullName", model?.DoctorId);
    }

    private async Task<bool> ValidateAppointment(Appointment model, bool isEdit = false)
    {
        var popupErrors = new List<string>();
        
        var doctor = await _doctorRepository.GetByIdAsync(model.DoctorId);
        if (doctor == null)
        {
            ModelState.AddModelError("DoctorId", "Geçersiz Hekim.");
            return false;
        }

        // Validate Active Status
        if (!doctor.IsActive && model.Status != "Cancelled" && model.Status != "Completed")
        {
            popupErrors.Add($"Dr. {doctor.FullName} pasif durumda olduğu için randevu verilemez veya güncellenemez. Lütfen aktif bir hekim seçin.");
        }

        // Validate Working Days
        if (!string.IsNullOrEmpty(doctor.WorkingDays))
        {
            var trCulture = new CultureInfo("tr-TR");
            var requestedDayName = trCulture.DateTimeFormat.GetDayName(model.AppointmentDate.DayOfWeek);
            
            var workingDaysList = doctor.WorkingDays.Split(',', StringSplitOptions.RemoveEmptyEntries)
                .Select(d => d.Trim().ToLower(trCulture))
                .ToList();

            if (!workingDaysList.Contains(requestedDayName.ToLower(trCulture)))
            {
                var errorMsg = $"Hekim bu gün ({requestedDayName}) çalışmıyor. Çalıştığı günler: {doctor.WorkingDays}";
                popupErrors.Add(errorMsg);
            }
        }

        // Validate Duplicate/Overlap for Doctor
        var startTime = model.AppointmentDate;
        var endTime = model.AppointmentDate.AddMinutes(model.DurationMinutes);

        var allAppointments = await _appointmentRepository.GetAllAsync();
        
        var doctorOverlappingAppointments = allAppointments
            .Where(a => a.DoctorId == model.DoctorId && a.Status != "Cancelled" && a.Status != "No-Show")
            .Where(a => (!isEdit || a.Id != model.Id)) // Ignore self if editing
            .Where(a => 
                (startTime >= a.AppointmentDate && startTime < a.AppointmentDate.AddMinutes(a.DurationMinutes)) ||
                (endTime > a.AppointmentDate && endTime <= a.AppointmentDate.AddMinutes(a.DurationMinutes)) ||
                (startTime <= a.AppointmentDate && endTime >= a.AppointmentDate.AddMinutes(a.DurationMinutes))
            ).ToList();

        foreach (var overlap in doctorOverlappingAppointments)
        {
            var patient = await _patientRepository.GetByIdAsync(overlap.PatientId);
            var patientName = patient != null ? patient.FullName : "Bilinmeyen Hasta";
            var overlapEndTime = overlap.AppointmentDate.AddMinutes(overlap.DurationMinutes);
            var errorMsg = $"Bu randevu, Dr. {doctor.FullName} adlı hekimin saat {overlap.AppointmentDate:HH:mm}-{overlapEndTime:HH:mm} arasında {patientName} ile olan randevusuyla çakışıyor.";
            popupErrors.Add(errorMsg);
        }

        // Validate Duplicate/Overlap for Patient (A patient cannot be in two places at once)
        var patientOverlappingAppointments = allAppointments
            .Where(a => a.PatientId == model.PatientId && a.Status != "Cancelled" && a.Status != "No-Show")
            .Where(a => (!isEdit || a.Id != model.Id)) // Ignore self if editing
            .Where(a => 
                (startTime >= a.AppointmentDate && startTime < a.AppointmentDate.AddMinutes(a.DurationMinutes)) ||
                (endTime > a.AppointmentDate && endTime <= a.AppointmentDate.AddMinutes(a.DurationMinutes)) ||
                (startTime <= a.AppointmentDate && endTime >= a.AppointmentDate.AddMinutes(a.DurationMinutes))
            ).ToList();

        foreach (var overlap in patientOverlappingAppointments)
        {
            var overlapDoctor = await _doctorRepository.GetByIdAsync(overlap.DoctorId);
            var doctorName = overlapDoctor != null ? overlapDoctor.FullName : "Bilinmeyen Hekim";
            var overlapEndTime = overlap.AppointmentDate.AddMinutes(overlap.DurationMinutes);
            
            // Avoid adding the exact same overlap error if it's the SAME doctor and patient
            // (The doctor overlap check above would have already caught it).
            if (overlap.DoctorId != model.DoctorId)
            {
                var errorMsg = $"Bu hastanın aynı saat aralığında ({overlap.AppointmentDate:HH:mm}-{overlapEndTime:HH:mm}) Dr. {doctorName} ile başka bir randevusu bulunmaktadır.";
                popupErrors.Add(errorMsg);
            }
        }

        if (popupErrors.Any())
        {
            TempData["ValidationPopupErrors"] = System.Text.Json.JsonSerializer.Serialize(popupErrors);
            return false;
        }

        return true;
    }
}
