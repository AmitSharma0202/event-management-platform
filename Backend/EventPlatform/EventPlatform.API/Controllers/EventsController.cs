using System.Text.Json;
using System.Text.RegularExpressions;
using EventPlatform.API.Data;
using EventPlatform.API.DTOs.Events;
using EventPlatform.API.Models;
using EventPlatform.API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.API.Controllers;

[Route("api/events")]
public partial class EventsController : BaseOrgController
{
    private static readonly JsonSerializerOptions CamelCaseJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private static readonly Dictionary<string, string> AllowedTemplates = new(StringComparer.OrdinalIgnoreCase)
    {
        ["modern"] = "modern",
        ["classic"] = "classic"
    };

    private static readonly Dictionary<string, string> AllowedFontFamilies = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Inter"] = "Inter",
        ["Poppins"] = "Poppins",
        ["Merriweather"] = "Merriweather",
        ["Roboto"] = "Roboto"
    };

    private static readonly Dictionary<string, string> AllowedSectionTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        ["About"] = "About",
        ["Schedule"] = "Schedule",
        ["Speakers"] = "Speakers",
        ["Sponsors"] = "Sponsors",
        ["Venue"] = "Venue",
        ["FAQs"] = "FAQs",
        ["Contact"] = "Contact"
    };

    private readonly AppDbContext _dbContext;
    private readonly IFileUploadService _fileUploadService;

    public EventsController(AppDbContext dbContext, IFileUploadService fileUploadService)
    {
        _dbContext = dbContext;
        _fileUploadService = fileUploadService;
    }

    [HttpGet]
    public async Task<ActionResult<List<EventDto>>> GetAll()
    {
        var orgId = CurrentOrganizationId;

        var events = await _dbContext.Events
            .AsNoTracking()
            .Where(e => e.OrganizationId == orgId)
            .OrderByDescending(e => e.CreatedAt)
            .Select(e => new EventDto
            {
                Id = e.Id,
                OrganizationId = e.OrganizationId,
                Slug = e.Slug,
                Title = e.Title,
                Description = e.Description,
                Category = e.Category,
                Date = e.Date,
                StartTime = e.StartTime,
                EndTime = e.EndTime,
                Mode = e.Mode,
                Venue = e.Venue,
                OrganizerName = e.OrganizerName,
                ContactEmail = e.ContactEmail,
                ContactPhone = e.ContactPhone,
                BannerUrl = e.BannerUrl,
                LogoUrl = e.LogoUrl,
                Status = e.Status,
                MaxCapacity = e.MaxCapacity,
                RegistrationCount = e.Registrations.Count,
                LandingPageJson = e.LandingPageJson,
                FormFieldsJson = e.FormFieldsJson,
                CreatedAt = e.CreatedAt
            })
            .ToListAsync();

        return Ok(events);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<EventDto>> GetById(int id)
    {
        var ev = await _dbContext.Events
            .AsNoTracking()
            .Select(e => new EventDto
            {
                Id = e.Id,
                OrganizationId = e.OrganizationId,
                Slug = e.Slug,
                Title = e.Title,
                Description = e.Description,
                Category = e.Category,
                Date = e.Date,
                StartTime = e.StartTime,
                EndTime = e.EndTime,
                Mode = e.Mode,
                Venue = e.Venue,
                OrganizerName = e.OrganizerName,
                ContactEmail = e.ContactEmail,
                ContactPhone = e.ContactPhone,
                BannerUrl = e.BannerUrl,
                LogoUrl = e.LogoUrl,
                Status = e.Status,
                MaxCapacity = e.MaxCapacity,
                RegistrationCount = e.Registrations.Count,
                LandingPageJson = e.LandingPageJson,
                FormFieldsJson = e.FormFieldsJson,
                CreatedAt = e.CreatedAt
            })
            .FirstOrDefaultAsync(e => e.Id == id);

        if (ev is null)
        {
            return NotFound(new { message = "Event not found." });
        }

        if (ev.OrganizationId != CurrentOrganizationId)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "You do not have permission to access this event." });
        }

        return Ok(ev);
    }

    [HttpPost]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<EventDto>> Create([FromForm] EventUpsertDto request)
    {
        if (!TryNormalizeMode(request.Mode, out var normalizedMode))
        {
            return BadRequest(new { message = "Mode must be either 'Online' or 'Offline'." });
        }

        string? bannerUrl = null;
        string? bannerFilePath = null;
        string? logoUrl = null;
        string? logoFilePath = null;

        if (request.Banner is { Length: > 0 })
        {
            var bannerResult = await _fileUploadService.SaveImageAsync(request.Banner, "Banner");
            if (!bannerResult.Success)
            {
                return BadRequest(new { message = bannerResult.ErrorMessage });
            }

            bannerUrl = bannerResult.Url;
            bannerFilePath = bannerResult.FilePath;
        }

        if (request.Logo is { Length: > 0 })
        {
            var logoResult = await _fileUploadService.SaveImageAsync(request.Logo, "Logo");
            if (!logoResult.Success)
            {
                _fileUploadService.DeleteFileIfExists(bannerFilePath);
                return BadRequest(new { message = logoResult.ErrorMessage });
            }

            logoUrl = logoResult.Url;
            logoFilePath = logoResult.FilePath;
        }

        var slug = await GenerateUniqueSlugAsync(request.Title);

        var ev = new Event
        {
            OrganizationId = CurrentOrganizationId,
            Slug = slug,
            Title = request.Title.Trim(),
            Description = request.Description.Trim(),
            Category = request.Category.Trim(),
            Date = request.Date,
            StartTime = request.StartTime.Trim(),
            EndTime = request.EndTime.Trim(),
            Mode = normalizedMode,
            Venue = request.Venue.Trim(),
            OrganizerName = request.OrganizerName.Trim(),
            ContactEmail = request.ContactEmail.Trim(),
            ContactPhone = request.ContactPhone.Trim(),
            BannerUrl = bannerUrl,
            LogoUrl = logoUrl,
            Status = "Draft",
            MaxCapacity = request.MaxCapacity,
            CreatedAt = DateTime.UtcNow
        };

        try
        {
            _dbContext.Events.Add(ev);
            await _dbContext.SaveChangesAsync();
        }
        catch
        {
            _fileUploadService.DeleteFileIfExists(bannerFilePath);
            _fileUploadService.DeleteFileIfExists(logoFilePath);
            throw;
        }

        return CreatedAtAction(nameof(GetById), new { id = ev.Id }, MapToDto(ev, 0));
    }

    [HttpPut("{id:int}")]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<EventDto>> Update(int id, [FromForm] EventUpsertDto request)
    {
        var (ev, errorResult) = await FindOwnedEventAsync(id, "You do not have permission to modify this event.");
        if (errorResult is not null || ev is null)
        {
            return errorResult ?? NotFound();
        }

        if (!TryNormalizeMode(request.Mode, out var normalizedMode))
        {
            return BadRequest(new { message = "Mode must be either 'Online' or 'Offline'." });
        }

        string? oldBannerUrl = null;
        string? newBannerFilePath = null;
        string? oldLogoUrl = null;
        string? newLogoFilePath = null;

        if (request.Banner is { Length: > 0 })
        {
            var bannerResult = await _fileUploadService.SaveImageAsync(request.Banner, "Banner");
            if (!bannerResult.Success)
            {
                return BadRequest(new { message = bannerResult.ErrorMessage });
            }

            oldBannerUrl = ev.BannerUrl;
            ev.BannerUrl = bannerResult.Url;
            newBannerFilePath = bannerResult.FilePath;
        }

        if (request.Logo is { Length: > 0 })
        {
            var logoResult = await _fileUploadService.SaveImageAsync(request.Logo, "Logo");
            if (!logoResult.Success)
            {
                _fileUploadService.DeleteFileIfExists(newBannerFilePath);
                return BadRequest(new { message = logoResult.ErrorMessage });
            }

            oldLogoUrl = ev.LogoUrl;
            ev.LogoUrl = logoResult.Url;
            newLogoFilePath = logoResult.FilePath;
        }

        ev.Title = request.Title.Trim();
        ev.Description = request.Description.Trim();
        ev.Category = request.Category.Trim();
        ev.Date = request.Date;
        ev.StartTime = request.StartTime.Trim();
        ev.EndTime = request.EndTime.Trim();
        ev.Mode = normalizedMode;
        ev.Venue = request.Venue.Trim();
        ev.OrganizerName = request.OrganizerName.Trim();
        ev.ContactEmail = request.ContactEmail.Trim();
        ev.ContactPhone = request.ContactPhone.Trim();
        ev.MaxCapacity = request.MaxCapacity;

        try
        {
            await _dbContext.SaveChangesAsync();
        }
        catch
        {
            _fileUploadService.DeleteFileIfExists(newBannerFilePath);
            _fileUploadService.DeleteFileIfExists(newLogoFilePath);
            throw;
        }

        _fileUploadService.DeleteByRelativeUrl(oldBannerUrl);
        _fileUploadService.DeleteByRelativeUrl(oldLogoUrl);

        var registrationCount = await _dbContext.Registrations.CountAsync(r => r.EventId == ev.Id);
        return Ok(MapToDto(ev, registrationCount));
    }

    [HttpPost("{id:int}/upload-image")]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult> UploadImage(int id, IFormFile? file)
    {
        var (_, errorResult) = await FindOwnedEventAsync(id, "You do not have permission to upload images for this event.");
        if (errorResult is not null)
        {
            return errorResult;
        }

        if (file is null || file.Length == 0)
        {
            return BadRequest(new { message = "Please select an image file to upload." });
        }

        var uploadResult = await _fileUploadService.SaveImageAsync(file, "Image");
        if (!uploadResult.Success)
        {
            return BadRequest(new { message = uploadResult.ErrorMessage });
        }

        return Ok(new { url = uploadResult.Url });
    }

    [HttpPut("{id:int}/landing-page")]
    public async Task<ActionResult<EventDto>> SaveLandingPage(int id, [FromBody] LandingPageConfigDto config)
    {
        var (ev, errorResult) = await FindOwnedEventAsync(id, "You do not have permission to modify this event's landing page.");
        if (errorResult is not null || ev is null)
        {
            return errorResult ?? NotFound();
        }

        if (!AllowedTemplates.TryGetValue(config.Template?.Trim() ?? string.Empty, out var normalizedTemplate))
        {
            return BadRequest(new { message = "Template must be either 'modern' or 'classic'." });
        }

        if (!AllowedFontFamilies.TryGetValue(config.FontFamily?.Trim() ?? string.Empty, out var normalizedFont))
        {
            return BadRequest(new { message = "FontFamily must be 'Inter', 'Poppins', 'Merriweather', or 'Roboto'." });
        }

        var primaryColor = (config.PrimaryColor ?? string.Empty).Trim();
        var backgroundColor = (config.BackgroundColor ?? string.Empty).Trim();
        if (!HexColorRegex().IsMatch(primaryColor) ||
            !HexColorRegex().IsMatch(backgroundColor))
        {
            return BadRequest(new { message = "PrimaryColor and BackgroundColor must be valid hex color strings (e.g. #4f46e5)." });
        }

        foreach (var section in config.Sections)
        {
            if (!AllowedSectionTypes.TryGetValue(section.Type?.Trim() ?? string.Empty, out var normalizedType))
            {
                return BadRequest(new { message = $"Unsupported section type '{section.Type}'." });
            }

            section.Type = normalizedType;
            section.Id = string.IsNullOrWhiteSpace(section.Id) ? Guid.NewGuid().ToString("N")[..8] : section.Id.Trim();
            section.Title = section.Title.Trim();
        }

        config.Template = normalizedTemplate;
        config.FontFamily = normalizedFont;
        config.PrimaryColor = primaryColor;
        config.BackgroundColor = backgroundColor;
        config.HeroTitle = config.HeroTitle.Trim();
        config.HeroSubtitle = (config.HeroSubtitle ?? string.Empty).Trim();
        config.Highlights = config.Highlights
            .Where(h => !string.IsNullOrWhiteSpace(h))
            .Select(h => h.Trim())
            .ToList();

        ev.LandingPageJson = JsonSerializer.Serialize(config, CamelCaseJsonOptions);
        await _dbContext.SaveChangesAsync();

        var registrationCount = await _dbContext.Registrations.CountAsync(r => r.EventId == ev.Id);
        return Ok(MapToDto(ev, registrationCount));
    }

    private async Task<(Event? Event, ActionResult? ErrorResult)> FindOwnedEventAsync(int id, string forbiddenMessage)
    {
        var ev = await _dbContext.Events.FirstOrDefaultAsync(e => e.Id == id);
        if (ev is null)
        {
            return (null, NotFound(new { message = "Event not found." }));
        }

        if (ev.OrganizationId != CurrentOrganizationId)
        {
            return (null, StatusCode(StatusCodes.Status403Forbidden, new { message = forbiddenMessage }));
        }

        return (ev, null);
    }

    private async Task<string> GenerateUniqueSlugAsync(string title)
    {
        var baseSlug = NonAlphanumericRegex().Replace(title.Trim().ToLowerInvariant(), "-").Trim('-');
        if (string.IsNullOrWhiteSpace(baseSlug))
        {
            baseSlug = "event";
        }

        if (baseSlug.Length > 180)
        {
            baseSlug = baseSlug[..180].TrimEnd('-');
        }

        var candidate = baseSlug;
        while (await _dbContext.Events.AnyAsync(e => e.Slug == candidate))
        {
            var suffix = Guid.NewGuid().ToString("N")[..4];
            candidate = $"{baseSlug}-{suffix}";
        }

        return candidate;
    }

    private static bool TryNormalizeMode(string mode, out string normalizedMode)
    {
        if (string.Equals(mode?.Trim(), "Online", StringComparison.OrdinalIgnoreCase))
        {
            normalizedMode = "Online";
            return true;
        }

        if (string.Equals(mode?.Trim(), "Offline", StringComparison.OrdinalIgnoreCase))
        {
            normalizedMode = "Offline";
            return true;
        }

        normalizedMode = string.Empty;
        return false;
    }

    private static EventDto MapToDto(Event ev, int registrationCount)
    {
        return new EventDto
        {
            Id = ev.Id,
            OrganizationId = ev.OrganizationId,
            Slug = ev.Slug,
            Title = ev.Title,
            Description = ev.Description,
            Category = ev.Category,
            Date = ev.Date,
            StartTime = ev.StartTime,
            EndTime = ev.EndTime,
            Mode = ev.Mode,
            Venue = ev.Venue,
            OrganizerName = ev.OrganizerName,
            ContactEmail = ev.ContactEmail,
            ContactPhone = ev.ContactPhone,
            BannerUrl = ev.BannerUrl,
            LogoUrl = ev.LogoUrl,
            Status = ev.Status,
            MaxCapacity = ev.MaxCapacity,
            RegistrationCount = registrationCount,
            LandingPageJson = ev.LandingPageJson,
            FormFieldsJson = ev.FormFieldsJson,
            CreatedAt = ev.CreatedAt
        };
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NonAlphanumericRegex();

    [GeneratedRegex("^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")]
    private static partial Regex HexColorRegex();
}
