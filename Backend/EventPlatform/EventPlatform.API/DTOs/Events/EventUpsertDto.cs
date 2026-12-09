using System.ComponentModel.DataAnnotations;

namespace EventPlatform.API.DTOs.Events;

public class EventUpsertDto
{
    [Required]
    [MaxLength(250)]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Description { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string Category { get; set; } = string.Empty;

    [Required]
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
    [EmailAddress]
    [MaxLength(256)]
    public string ContactEmail { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    public string ContactPhone { get; set; } = string.Empty;

    [Range(1, int.MaxValue, ErrorMessage = "MaxCapacity must be at least 1.")]
    public int MaxCapacity { get; set; }

    public IFormFile? Banner { get; set; }

    public IFormFile? Logo { get; set; }
}
