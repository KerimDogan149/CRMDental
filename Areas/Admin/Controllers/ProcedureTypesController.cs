using CRMDental.Web.Models;
using CRMDental.Web.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CRMDental.Web.Areas.Admin.Controllers;

[Area("Admin")]
[Authorize]
public class ProcedureTypesController : Controller
{
    private readonly IRepository<ProcedureType> _repository;

    public ProcedureTypesController(IRepository<ProcedureType> repository)
    {
        _repository = repository;
    }

    public async Task<IActionResult> Index(string? searchName, int page = 1)
    {
        int pageSize = 20;
        ViewData["SearchName"] = searchName;

        System.Linq.Expressions.Expression<Func<ProcedureType, bool>>? filter = null;
        if (!string.IsNullOrWhiteSpace(searchName))
        {
            filter = p => p.Name.Contains(searchName);
        }

        var result = await _repository.GetPagedAsync(
            page, 
            pageSize, 
            filter,
            orderBy: q => q.OrderByDescending(x => x.Id)
        );
        
        var totalPages = (int)Math.Ceiling(result.TotalCount / (double)pageSize);
        
        ViewBag.CurrentPage = Math.Max(1, Math.Min(page, Math.Max(1, totalPages)));
        ViewBag.TotalPages = Math.Max(1, totalPages);
        ViewBag.TotalCount = result.TotalCount;

        return View(result.Items);
    }

    public IActionResult Create()
    {
        return View();
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create(ProcedureType model)
    {
        if (ModelState.IsValid)
        {
            await _repository.AddAsync(model);
            TempData["SuccessMessage"] = $"'{model.Name}' başarıyla eklendi.";
            return RedirectToAction(nameof(Index));
        }
        TempData["ErrorMessage"] = "Lütfen formdaki hataları kontrol ediniz.";
        return View(model);
    }

    public async Task<IActionResult> Edit(int id)
    {
        var model = await _repository.GetByIdAsync(id);
        if (model == null) return NotFound();
        
        return View(model);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Edit(int id, ProcedureType model)
    {
        if (id != model.Id) return NotFound();

        if (ModelState.IsValid)
        {
            await _repository.UpdateAsync(model);
            TempData["SuccessMessage"] = $"'{model.Name}' başarıyla güncellendi.";
            return RedirectToAction(nameof(Index));
        }
        TempData["ErrorMessage"] = "Lütfen formdaki hataları kontrol ediniz.";
        return View(model);
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Delete(int id)
    {
        var model = await _repository.GetByIdAsync(id);
        if (model != null)
        {
            await _repository.DeleteAsync(id);
            TempData["SuccessMessage"] = $"'{model.Name}' başarıyla silindi.";
        }
        return RedirectToAction(nameof(Index));
    }

}
