using EventPlatform.API.DTOs.Events;

namespace EventPlatform.API.DTOs.Dashboard;

public class DashboardResponseDto
{
    public int TotalEvents { get; set; }
    public int ActiveEvents { get; set; }
    public int TotalRegistrations { get; set; }
    public List<EventDto> UpcomingEvents { get; set; } = new();
    public List<EventDto> PastEvents { get; set; } = new();
    public List<RecentRegistrationDto> RecentRegistrations { get; set; } = new();
}

public class RecentRegistrationDto
{
    public int Id { get; set; }
    public string RegistrationCode { get; set; } = string.Empty;
    public int EventId { get; set; }
    public string EventTitle { get; set; } = string.Empty;
    public string TicketCategoryName { get; set; } = string.Empty;
    public string AttendeeName { get; set; } = string.Empty;
    public string AttendeeEmail { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}
