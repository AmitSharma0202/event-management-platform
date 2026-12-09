using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using EventPlatform.API.Data;
using EventPlatform.API.DTOs.Auth;
using EventPlatform.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace EventPlatform.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private static readonly HashSet<string> AllowedImageExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".gif", ".webp"
    };

    private const long MaxLogoSizeBytes = 5 * 1024 * 1024;

    private readonly AppDbContext _dbContext;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;

    public AuthController(
        AppDbContext dbContext,
        IConfiguration configuration,
        IWebHostEnvironment environment)
    {
        _dbContext = dbContext;
        _configuration = configuration;
        _environment = environment;
    }

    [HttpPost("register")]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<AuthResponseDto>> Register([FromForm] RegisterRequestDto request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var emailExists = await _dbContext.Organizations
            .AnyAsync(o => o.Email.ToLower() == normalizedEmail);

        if (emailExists)
        {
            return Conflict(new { message = "An organization with this email already exists." });
        }

        string? logoUrl = null;
        string? savedFilePath = null;

        if (request.Logo is { Length: > 0 })
        {
            if (request.Logo.Length > MaxLogoSizeBytes)
            {
                return BadRequest(new { message = "Logo file size must not exceed 5 MB." });
            }

            var extension = Path.GetExtension(request.Logo.FileName);
            if (string.IsNullOrWhiteSpace(extension) || !AllowedImageExtensions.Contains(extension))
            {
                return BadRequest(new { message = "Invalid logo image format. Allowed formats: .jpg, .jpeg, .png, .gif, .webp." });
            }

            var webRootPath = _environment.WebRootPath
                ?? Path.Combine(_environment.ContentRootPath, "wwwroot");
            var uploadsDir = Path.Combine(webRootPath, "uploads");
            Directory.CreateDirectory(uploadsDir);

            var uniqueFileName = $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
            savedFilePath = Path.Combine(uploadsDir, uniqueFileName);

            await using (var stream = new FileStream(savedFilePath, FileMode.Create))
            {
                await request.Logo.CopyToAsync(stream);
            }

            logoUrl = $"/uploads/{uniqueFileName}";
        }

        var organization = new Organization
        {
            Name = request.Name.Trim(),
            Email = normalizedEmail,
            Phone = request.Phone.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
            LogoUrl = logoUrl,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        try
        {
            _dbContext.Organizations.Add(organization);
            await _dbContext.SaveChangesAsync();
        }
        catch
        {
            if (savedFilePath is not null && System.IO.File.Exists(savedFilePath))
            {
                System.IO.File.Delete(savedFilePath);
            }

            throw;
        }

        var response = new AuthResponseDto
        {
            Token = GenerateJwtToken(organization),
            Organization = MapToProfileDto(organization)
        };

        return CreatedAtAction(nameof(Me), response);
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login([FromBody] LoginRequestDto request)
    {
        var normalizedEmail = request.Email.Trim().ToLowerInvariant();

        var organization = await _dbContext.Organizations
            .FirstOrDefaultAsync(o => o.Email.ToLower() == normalizedEmail);

        if (organization is null || !BCrypt.Net.BCrypt.Verify(request.Password, organization.PasswordHash))
        {
            return Unauthorized(new { message = "Invalid email or password." });
        }

        if (!organization.IsActive)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Organization account is inactive." });
        }

        return Ok(new AuthResponseDto
        {
            Token = GenerateJwtToken(organization),
            Organization = MapToProfileDto(organization)
        });
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<OrganizationProfileDto>> Me()
    {
        var claimValue = User.FindFirstValue("OrganizationId");
        if (string.IsNullOrWhiteSpace(claimValue) || !int.TryParse(claimValue, out var organizationId) || organizationId <= 0)
        {
            return Unauthorized(new { message = "Invalid authentication token." });
        }

        var organization = await _dbContext.Organizations
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == organizationId && o.IsActive);

        if (organization is null)
        {
            return Unauthorized(new { message = "Organization not found or inactive." });
        }

        return Ok(MapToProfileDto(organization));
    }

    private string GenerateJwtToken(Organization organization)
    {
        var jwtSection = _configuration.GetSection("JwtSettings");
        var secretKey = jwtSection["SecretKey"]
            ?? throw new InvalidOperationException("JwtSettings:SecretKey is not configured.");
        var issuer = jwtSection["Issuer"]
            ?? throw new InvalidOperationException("JwtSettings:Issuer is not configured.");
        var audience = jwtSection["Audience"]
            ?? throw new InvalidOperationException("JwtSettings:Audience is not configured.");
        var expiryMinutes = int.TryParse(jwtSection["ExpiryMinutes"], out var parsedMinutes) && parsedMinutes > 0
            ? parsedMinutes
            : 1440;

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, organization.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new Claim("OrganizationId", organization.Id.ToString()),
            new Claim("Email", organization.Email),
            new Claim("Name", organization.Name)
        };

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(expiryMinutes),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private static OrganizationProfileDto MapToProfileDto(Organization organization)
    {
        return new OrganizationProfileDto
        {
            Id = organization.Id,
            Name = organization.Name,
            Email = organization.Email,
            Phone = organization.Phone,
            LogoUrl = organization.LogoUrl,
            Description = organization.Description,
            IsActive = organization.IsActive,
            CreatedAt = organization.CreatedAt
        };
    }
}
