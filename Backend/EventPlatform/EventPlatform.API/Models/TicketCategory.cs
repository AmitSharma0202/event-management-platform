using System.ComponentModel.DataAnnotations;

namespace EventPlatform.API.Models;

public class TicketCategory
{
    public int Id { get; set; }

    public int EventId { get; set; }

    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    public int TotalQuantity { get; set; }

    public int RegisteredCount { get; set; } = 0;

    public DateTime RegStartDate { get; set; }

    public DateTime RegEndDate { get; set; }

    public Event? Event { get; set; }

    public ICollection<Registration> Registrations { get; set; } = new List<Registration>();
}
