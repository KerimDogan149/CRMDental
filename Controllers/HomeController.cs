using System.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Memory;
using CRMDental.Web.Models;

namespace CRMDental.Web.Controllers;

public class HomeController : Controller
{
    private readonly ILogger<HomeController> _logger;
    private readonly CRMDental.Web.Data.ApplicationDbContext _context;
    private readonly IMemoryCache _cache;
    private static readonly object _ipLock = new object();

    public HomeController(ILogger<HomeController> logger, CRMDental.Web.Data.ApplicationDbContext context, IMemoryCache cache)
    {
        _logger = logger;
        _context = context;
        _cache = cache;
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
        // IP tabanlı bot koruması / Çift tıklama (Race condition) engelleme
        var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown_ip";
        var cacheKey = $"AppointmentRequest_{clientIp}";

        lock (_ipLock)
        {
            if (_cache.TryGetValue(cacheKey, out _))
            {
                TempData["AppointmentError"] = "Kısa süre içinde birden fazla talep gönderemezsiniz. Lütfen 5 dakika sonra tekrar deneyin.";
                return RedirectToAppointment();
            }

            // Çift tıklamaları anında engellemek için önce kısa süreli (10 sn) bir kilit koyuyoruz.
            _cache.Set(cacheKey, true, TimeSpan.FromSeconds(10));
        }

        if (!ModelState.IsValid)
        {
            // Eğer form hatalıysa, kullanıcının düzeltip hemen gönderebilmesi için kilidi kaldırıyoruz.
            _cache.Remove(cacheKey);
            TempData["AppointmentError"] = "Lütfen ad ve telefon alanlarını kontrol edin.";
            return RedirectToAppointment();
        }

        // Talep başarıyla veritabanına işlenecek, süreyi 5 dakikaya uzatıyoruz.
        _cache.Set(cacheKey, true, TimeSpan.FromMinutes(5));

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
