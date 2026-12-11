namespace EventPlatform.API.DTOs.Events;

public class UpdateEventStatusDto
{
    public string Status { get; set; } = string.Empty;
}

public class EventTicketBreakdownDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int TotalQuantity { get; set; }
    public int RegisteredCount { get; set; }
    public int RemainingSeats { get; set; }
}

public class EventRegistrationDto
{
    public int Id { get; set; }
    public string RegistrationCode { get; set; } = string.Empty;
    public int TicketCategoryId { get; set; }
    public string TicketCategoryName { get; set; } = string.Empty;
    public string AttendeeName { get; set; } = string.Empty;
    public string AttendeeEmail { get; set; } = string.Empty;
    public string AttendeePhone { get; set; } = string.Empty;
    public string ResponsesJson { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class EventRegistrationsResponseDto
{
    public int TotalRegistrations { get; set; }
    public int MaxCapacity { get; set; }
    public int RemainingSeats { get; set; }
    public List<EventTicketBreakdownDto> TicketBreakdown { get; set; } = new();
    public List<EventRegistrationDto> Registrations { get; set; } = new();
}
