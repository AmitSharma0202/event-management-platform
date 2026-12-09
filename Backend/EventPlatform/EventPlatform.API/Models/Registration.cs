using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EventPlatform.API.Models;

public class Registration
{
    public int Id { get; set; }

    [Required]
    [MaxLength(64)]
    public string RegistrationCode { get; set; } = string.Empty;

    public int EventId { get; set; }

    public int TicketCategoryId { get; set; }

    [Required]
    [MaxLength(200)]
    public string AttendeeName { get; set; } = string.Empty;

    [Required]
    [MaxLength(256)]
    public string AttendeeEmail { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    public string AttendeePhone { get; set; } = string.Empty;

    [Required]
    [Column(TypeName = "nvarchar(max)")]
    public string ResponsesJson { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Event? Event { get; set; }

    public TicketCategory? TicketCategory { get; set; }
}
