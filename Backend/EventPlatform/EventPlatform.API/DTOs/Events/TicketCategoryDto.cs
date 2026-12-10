using System.ComponentModel.DataAnnotations;

namespace EventPlatform.API.DTOs.Events;

public class TicketCategoryDto
{
    public int Id { get; set; }
    public int EventId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int TotalQuantity { get; set; }
    public int RegisteredCount { get; set; }
    public int RemainingSeats { get; set; }
    public DateTime RegStartDate { get; set; }
    public DateTime RegEndDate { get; set; }
}

public class TicketCategoryUpsertDto
{
    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [Range(1, int.MaxValue, ErrorMessage = "TotalQuantity must be at least 1.")]
    public int TotalQuantity { get; set; }

    [Required]
    public DateTime RegStartDate { get; set; }

    [Required]
    public DateTime RegEndDate { get; set; }
}
