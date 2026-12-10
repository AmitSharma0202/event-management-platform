using System.ComponentModel.DataAnnotations;

namespace EventPlatform.API.DTOs.Events;

public class FormFieldDto
{
    [Required]
    public string Id { get; set; } = string.Empty;

    [Required]
    [MaxLength(200)]
    public string Label { get; set; } = string.Empty;

    [Required]
    public string Type { get; set; } = "text";

    public bool Required { get; set; }

    [MaxLength(300)]
    public string? Placeholder { get; set; }

    public List<string> Options { get; set; } = new();

    public int? MinLength { get; set; }

    public int? MaxLength { get; set; }

    public double? Min { get; set; }

    public double? Max { get; set; }
}
