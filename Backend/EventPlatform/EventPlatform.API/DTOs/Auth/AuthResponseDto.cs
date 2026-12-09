namespace EventPlatform.API.DTOs.Auth;

public class AuthResponseDto
{
    public string Token { get; set; } = string.Empty;
    public OrganizationProfileDto Organization { get; set; } = new();
}
