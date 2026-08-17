using Microsoft.AspNetCore.Mvc;
using CRMDental.Web.Models;
using CRMDental.Web.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

namespace CRMDental.Web.Areas.Admin.Controllers;

[Area("Admin")]
[Authorize]
public class AppointmentRequestsController : Controller
{
    private readonly IRepository<AppointmentRequest> _repository;

    public AppointmentRequestsController(IRepository<AppointmentRequest> repository)
    {
        _repository = repository;
    }

    // GET: Admin/AppointmentRequests
    public async Task<IActionResult> Index(string? searchName = null, string? searchPhone = null, string? searchTreatment = null, string filterRead = "all", string filterCalled = "all", int page = 1)
    {
        int pageSize = 20;

        var stats = await _repository.Query()
            .AsNoTracking()
            .GroupBy(x => 1)
            .Select(g => new {
                TotalCount = g.Count(),
                UnreadCount = g.Count(x => !x.IsRead),
                CalledCount = g.Count(x => x.IsCalled)
            })
            .FirstOrDefaultAsync();

        var totalCount = stats?.TotalCount ?? 0;
        var unreadCount = stats?.UnreadCount ?? 0;
        var calledCount = stats?.CalledCount ?? 0;
        var waitingCount = totalCount - calledCount;

        var nameTerm = searchName?.Trim();
        var phoneTerm = searchPhone?.Trim();
        var treatmentTerm = searchTreatment?.Trim();

        Func<IQueryable<AppointmentRequest>, IQueryable<AppointmentRequest>> queryBuilder = q => 
        {
            q = q.AsNoTracking();

            if (filterRead == "unread") q = q.Where(r => !r.IsRead);
            else if (filterRead == "read") q = q.Where(r => r.IsRead);

            if (filterCalled == "waiting") q = q.Where(r => !r.IsCalled);
            else if (filterCalled == "called") q = q.Where(r => r.IsCalled);

            if (!string.IsNullOrEmpty(nameTerm)) q = q.Where(r => r.FullName.Contains(nameTerm));
            if (!string.IsNullOrEmpty(phoneTerm)) q = q.Where(r => r.Phone.Contains(phoneTerm));
            if (!string.IsNullOrEmpty(treatmentTerm)) q = q.Where(r => r.Treatment != null && r.Treatment.Contains(treatmentTerm));

            return q;
        };

        var pagedResult = await _repository.GetPagedAsync(
            pageIndex: page,
            pageSize: pageSize,
            queryBuilder: queryBuilder,
            orderBy: q => q.OrderByDescending(r => r.CreatedAt));

        var viewModel = new AppointmentRequestIndexViewModel
        {
            Requests = pagedResult.Items,
            CurrentPage = page,
            PageSize = pageSize,
            TotalFilteredCount = pagedResult.TotalCount,
            TotalPages = (int)Math.Ceiling(pagedResult.TotalCount / (double)pageSize),
            SearchName = searchName,
            SearchPhone = searchPhone,
            SearchTreatment = searchTreatment,
            FilterRead = filterRead,
            FilterCalled = filterCalled,
            TotalCount = totalCount,
            UnreadCount = unreadCount,
            WaitingCount = waitingCount,
            CalledCount = calledCount
        };

        return View(viewModel);
    }

    // GET: Admin/AppointmentRequests/Details/5
    public async Task<IActionResult> Details(int? id)
    {
        if (id == null)
        {
            return NotFound();
        }

        var request = await _repository.GetByIdAsync(id);
        if (request == null)
        {
            return NotFound();
        }

        // Randevu detayına bakıldığında "Okundu" olarak işaretle
        if (!request.IsRead)
        {
            request.IsRead = true;
            await _repository.UpdateAsync(request);
        }

        return View(request);
    }

    // POST: Admin/AppointmentRequests/Delete/5
    [HttpPost, ActionName("Delete")]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> DeleteConfirmed(int id)
    {
        await _repository.DeleteAsync(id);
        TempData["SuccessMessage"] = "Randevu talebi başarıyla silindi.";
        return RedirectToAction(nameof(Index));
    }

    // POST: Admin/AppointmentRequests/ToggleCallStatus
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> ToggleCallStatus(int id)
    {
        var request = await _repository.GetByIdAsync(id);
        if (request == null)
        {
            return Json(new { success = false, message = "Kayıt bulunamadı." });
        }

        request.IsCalled = !request.IsCalled;
        await _repository.UpdateAsync(request);

        return Json(new { success = true, isCalled = request.IsCalled });
    }
}
