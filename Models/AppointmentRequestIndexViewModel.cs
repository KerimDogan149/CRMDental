using System.Collections.Generic;

namespace CRMDental.Web.Models;

public class AppointmentRequestIndexViewModel
{
    public IEnumerable<AppointmentRequest> Requests { get; set; } = new List<AppointmentRequest>();
    
    // Pagination
    public int CurrentPage { get; set; } = 1;
    public int PageSize { get; set; } = 20;
    public int TotalPages { get; set; }
    public int TotalFilteredCount { get; set; }

    // Search and Filter State
    public string? SearchName { get; set; } = string.Empty;
    public string? SearchPhone { get; set; } = string.Empty;
    public string? SearchTreatment { get; set; } = string.Empty;
    public string FilterRead { get; set; } = "all";
    public string FilterCalled { get; set; } = "all";

    // Global Statistics (independent of pagination/search)
    public int TotalCount { get; set; }
    public int UnreadCount { get; set; }
    public int WaitingCount { get; set; }
    public int CalledCount { get; set; }
}
