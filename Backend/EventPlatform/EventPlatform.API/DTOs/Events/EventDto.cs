namespace EventPlatform.API.DTOs.Events;

public class EventDto
{
    public int Id { get; set; }
    public int OrganizationId { get; set; }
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
    public string Status { get; set; } = string.Empty;
    public int MaxCapacity { get; set; }
    public int RegistrationCount { get; set; }
    public string? LandingPageJson { get; set; }
    public string? FormFieldsJson { get; set; }
    public DateTime CreatedAt { get; set; }
}
