using System.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using CRMDental.Web.Models;

namespace CRMDental.Web.Controllers;

public class HomeController : Controller
{
    private readonly ILogger<HomeController> _logger;
    private readonly CRMDental.Web.Data.ApplicationDbContext _context;

    public HomeController(ILogger<HomeController> logger, CRMDental.Web.Data.ApplicationDbContext context)
    {
        _logger = logger;
        _context = context;
    }

    public IActionResult Index()
    {
        return View();
    }

    public IActionResult Privacy()
    {
        return View();
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Appointment(AppointmentRequest request)
    {
        if (!ModelState.IsValid)
        {
            TempData["AppointmentError"] = "Lütfen ad ve telefon alanlarını kontrol edin.";
            return RedirectToAppointment();
        }

        _logger.LogInformation(
            "Appointment request received for treatment {Treatment}",
            string.IsNullOrWhiteSpace(request.Treatment) ? "genel" : request.Treatment);

        request.CreatedAt = DateTime.Now;
        request.IsRead = false;
        
        _context.AppointmentRequests.Add(request);
        await _context.SaveChangesAsync();

        TempData["AppointmentSuccess"] =
            "Randevu talebiniz alındı. Ekibimiz aynı gün içinde sizi arayacak.";

        return RedirectToAppointment();
    }

    // Land back on the form itself, not the top of the page — the confirmation
    // and error banners render inside it and would otherwise be off-screen.
    private IActionResult RedirectToAppointment()
    {
        return Redirect($"{Url.Action(nameof(Index))}#appointment");
    }

    [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
    public IActionResult Error()
    {
        return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
    }
}
