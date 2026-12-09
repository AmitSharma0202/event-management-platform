using System.ComponentModel.DataAnnotations;

namespace EventPlatform.API.DTOs.Auth;

public class RegisterRequestDto
{
    [Required]
    [MaxLength(200)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [MaxLength(256)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    public string Phone { get; set; } = string.Empty;

    [Required]
    [MinLength(6)]
    public string Password { get; set; } = string.Empty;

    public string? Description { get; set; }

    public IFormFile? Logo { get; set; }
}
