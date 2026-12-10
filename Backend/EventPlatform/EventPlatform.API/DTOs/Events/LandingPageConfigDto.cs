using System.ComponentModel.DataAnnotations;

namespace EventPlatform.API.DTOs.Events;

public class LandingPageConfigDto
{
    [Required]
    public string Template { get; set; } = "modern";

    [Required]
    public string PrimaryColor { get; set; } = "#4f46e5";

    [Required]
    public string BackgroundColor { get; set; } = "#ffffff";

    [Required]
    public string FontFamily { get; set; } = "Inter";

    [Required]
    public string HeroTitle { get; set; } = string.Empty;

    public string HeroSubtitle { get; set; } = string.Empty;

    public string? HeroBannerUrl { get; set; }

    public List<string> Highlights { get; set; } = new();

    public List<LandingPageSectionDto> Sections { get; set; } = new();
}

public class LandingPageSectionDto
{
    [Required]
    public string Id { get; set; } = string.Empty;

    [Required]
    public string Type { get; set; } = string.Empty;

    [Required]
    public string Title { get; set; } = string.Empty;

    public bool Visible { get; set; } = true;

    public string? Content { get; set; }

    public string? Address { get; set; }

    public string? MapNote { get; set; }

    public string? Email { get; set; }

    public string? Phone { get; set; }

    public List<LandingPageSectionItemDto> Items { get; set; } = new();
}

public class LandingPageSectionItemDto
{
    public string? Time { get; set; }
    public string? Topic { get; set; }
    public string? Name { get; set; }
    public string? Role { get; set; }
    public string? PhotoUrl { get; set; }
    public string? LogoUrl { get; set; }
    public string? Tier { get; set; }
    public string? Question { get; set; }
    public string? Answer { get; set; }
    public string? Description { get; set; }
}
