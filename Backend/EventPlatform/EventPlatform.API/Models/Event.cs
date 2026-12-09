using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EventPlatform.API.Models;

public class Event
{
    public int Id { get; set; }

    public int OrganizationId { get; set; }

    [Required]
    [MaxLength(200)]
    public string Slug { get; set; } = string.Empty;

    [Required]
    [MaxLength(250)]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Description { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string Category { get; set; } = string.Empty;

    public DateTime Date { get; set; }

    [Required]
    [MaxLength(20)]
    public string StartTime { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    public string EndTime { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    public string Mode { get; set; } = string.Empty;

    [Required]
    [MaxLength(500)]
    public string Venue { get; set; } = string.Empty;

    [Required]
    [MaxLength(200)]
    public string OrganizerName { get; set; } = string.Empty;

    [Required]
    [MaxLength(256)]
    public string ContactEmail { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    public string ContactPhone { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? BannerUrl { get; set; }

    [MaxLength(500)]
    public string? LogoUrl { get; set; }

    [Required]
    [MaxLength(20)]
    public string Status { get; set; } = "Draft";

    public int MaxCapacity { get; set; }

    [Column(TypeName = "nvarchar(max)")]
    public string? LandingPageJson { get; set; }

    [Column(TypeName = "nvarchar(max)")]
    public string? FormFieldsJson { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Organization? Organization { get; set; }

    public ICollection<TicketCategory> TicketCategories { get; set; } = new List<TicketCategory>();

    public ICollection<Registration> Registrations { get; set; } = new List<Registration>();
}
