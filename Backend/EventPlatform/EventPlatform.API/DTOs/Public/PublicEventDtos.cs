using System.Text.Json;

namespace EventPlatform.API.DTOs.Public;

public class PublicEventOrganizationDto
{
    public string Name { get; set; } = string.Empty;
    public string? LogoUrl { get; set; }
}

public class PublicTicketCategoryDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int TotalQuantity { get; set; }
    public int RegisteredCount { get; set; }
    public int RemainingSeats { get; set; }
    public DateTime RegStartDate { get; set; }
    public DateTime RegEndDate { get; set; }
    public bool IsAvailable { get; set; }
}

public class PublicEventDto
{
    public int Id { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public DateTime Date { get; set; }
    public string StartTime { get; set; } = string.Empty;
    public string EndTime { get; set; } = string.Empty;
    public string Mode { get; set; } = string.Empty;
    public string Venue { get; set; } = string.Empty;
    public string OrganizerName { get; set; } = string.Empty;
    public string ContactEmail { get; set; } = string.Empty;
    public string ContactPhone { get; set; } = string.Empty;
    public string? BannerUrl { get; set; }
    public string? LogoUrl { get; set; }
    public int MaxCapacity { get; set; }
    public int TotalRegistrations { get; set; }
    public int? RemainingSeats { get; set; }
    public string? LandingPageJson { get; set; }
    public string? FormFieldsJson { get; set; }
    public PublicEventOrganizationDto Organization { get; set; } = new();
    public List<PublicTicketCategoryDto> TicketCategories { get; set; } = new();
}

public class PublicRegistrationRequest
{
    public int TicketCategoryId { get; set; }
    public string AttendeeName { get; set; } = string.Empty;
    public string AttendeeEmail { get; set; } = string.Empty;
    public string AttendeePhone { get; set; } = string.Empty;
    public Dictionary<string, JsonElement>? Responses { get; set; }
}

public class PublicRegistrationResponse
{
    public string RegistrationCode { get; set; } = string.Empty;
    public string EventTitle { get; set; } = string.Empty;
    public string TicketCategoryName { get; set; } = string.Empty;
    public string AttendeeName { get; set; } = string.Empty;
    public string AttendeeEmail { get; set; } = string.Empty;
}
