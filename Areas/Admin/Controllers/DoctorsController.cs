using CRMDental.Web.Repositories;
using CRMDental.Web.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CRMDental.Web.Areas.Admin.Controllers;

[Area("Admin")]
[Authorize]
public class DoctorsController : Controller
{
    private readonly IRepository<Doctor> _repository;

    public DoctorsController(IRepository<Doctor> repository)
    {
        _repository = repository;
    }

    // GET: Admin/Doctors
    public async Task<IActionResult> Index(string? searchName, List<string>? searchDays, int page = 1)
    {
        int pageSize = 20; // Sayfa başına gösterilecek kayıt sayısı
        
        ViewData["SearchName"] = searchName;
        ViewData["SearchDays"] = searchDays ?? new List<string>();

        // 1. İstatistikleri hesapla (tüm hekimler üzerinden)
        var allStats = await _repository.Query()
            .GroupBy(x => 1)
            .Select(g => new {
                Total = g.Count(),
                Active = g.Count(d => d.IsActive)
            })
            .FirstOrDefaultAsync();

        ViewBag.TotalCount = allStats?.Total ?? 0;
        ViewBag.ActiveCount = allStats?.Active ?? 0;
        ViewBag.PassiveCount = (allStats?.Total ?? 0) - (allStats?.Active ?? 0);

        // 2. Sayfalama (Pagination) ve Filtreleme
        Func<IQueryable<CRMDental.Web.Models.Doctor>, IQueryable<CRMDental.Web.Models.Doctor>> queryBuilder = q =>
        {
            if (!string.IsNullOrWhiteSpace(searchName))
            {
                q = q.Where(d => d.FirstName.Contains(searchName) || d.LastName.Contains(searchName));
            }

            if (searchDays != null && searchDays.Any(d => !string.IsNullOrWhiteSpace(d)))
            {
                var validDays = searchDays.Where(d => !string.IsNullOrWhiteSpace(d)).ToList();
                foreach (var day in validDays)
                {
                    q = q.Where(d => d.WorkingDays != null && d.WorkingDays.Contains(day));
                }
            }
            return q;
        };

        var pagedResult = await _repository.GetPagedAsync(
            pageIndex: page,
            pageSize: pageSize,
            queryBuilder: queryBuilder,
            orderBy: q => q.OrderBy(d => d.FirstName).ThenBy(d => d.LastName)
        );

        ViewBag.CurrentPage = page;
        ViewBag.TotalPages = (int)Math.Ceiling(pagedResult.TotalCount / (double)pageSize);

        return View(pagedResult.Items);
    }

    // GET: Admin/Doctors/Create
    public IActionResult Create()
    {
        return View();
    }

    // POST: Admin/Doctors/Create
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create([Bind("FirstName,LastName,WorkingDays,IsActive")] Doctor doctor)
    {
        if (doctor.IsActive && string.IsNullOrWhiteSpace(doctor.WorkingDays))
        {
            var msg = "Hekim sistemde 'Aktif' ise, randevu takvimi için en az 1 çalışma günü seçmelisiniz.";
            ModelState.AddModelError("WorkingDays", msg);
            TempData["ErrorMessage"] = msg;
        }

        if (ModelState.IsValid)
        {
            doctor.CreatedAt = DateTime.UtcNow;
            await _repository.AddAsync(doctor);
            TempData["SuccessMessage"] = $"{doctor.FullName} başarıyla eklendi.";
            return RedirectToAction(nameof(Index));
        }
        return View(doctor);
    }

    // GET: Admin/Doctors/Edit/5
    public async Task<IActionResult> Edit(int? id)
    {
        if (id == null)
        {
            return NotFound();
        }

        var doctor = await _repository.GetByIdAsync(id);
        if (doctor == null)
        {
            return NotFound();
        }
        return View(doctor);
    }

    // POST: Admin/Doctors/Edit/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Edit(int id, [Bind("Id,FirstName,LastName,WorkingDays,IsActive,CreatedAt")] Doctor doctor)
    {
        if (id != doctor.Id)
        {
            return NotFound();
        }

        if (doctor.IsActive && string.IsNullOrWhiteSpace(doctor.WorkingDays))
        {
            var msg = "Hekim sistemde 'Aktif' ise, randevu takvimi için en az 1 çalışma günü seçmelisiniz.";
            ModelState.AddModelError("WorkingDays", msg);
            TempData["ErrorMessage"] = msg;
        }

        if (ModelState.IsValid)
        {
            try
            {
                await _repository.UpdateAsync(doctor);
            }
            catch (DbUpdateConcurrencyException)
            {
                var exists = await _repository.GetByIdAsync(doctor.Id) != null;
                if (!exists)
                {
                    return NotFound();
                }
                else
                {
                    throw;
                }
            }
            TempData["SuccessMessage"] = $"{doctor.FullName} bilgileri başarıyla güncellendi.";
            return RedirectToAction(nameof(Index));
        }
        return View(doctor);
    }

    // POST: Admin/Doctors/Delete/5
    [HttpPost, ActionName("Delete")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> DeleteConfirmed(int id)
    {
        var doctor = await _repository.GetByIdAsync(id);
        if (doctor != null)
        {
            await _repository.DeleteAsync(doctor);
            TempData["SuccessMessage"] = $"{doctor.FullName} sistemden başarıyla silindi.";
        }
        
        return RedirectToAction(nameof(Index));
    }
}
