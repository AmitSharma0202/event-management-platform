using System.Text;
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

    private static readonly Dictionary<string, string> AllowedFieldTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        ["text"] = "text",
        ["textarea"] = "textarea",
        ["email"] = "email",
        ["phone"] = "phone",
        ["number"] = "number",
        ["dropdown"] = "dropdown",
        ["radio"] = "radio",
        ["checkbox"] = "checkbox",
        ["date"] = "date"
    };

    private static readonly HashSet<string> OptionFieldTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "dropdown",
        "radio",
        "checkbox"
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

    [HttpPut("{id:int}/form-fields")]
    public async Task<ActionResult<EventDto>> SaveFormFields(int id, [FromBody] List<FormFieldDto> fields)
    {
        var (ev, errorResult) = await FindOwnedEventAsync(id, "You do not have permission to modify this event's registration form.");
        if (errorResult is not null || ev is null)
        {
            return errorResult ?? NotFound();
        }

        if (fields is null || fields.Count == 0)
        {
            return BadRequest(new { message = "At least one registration form field is required." });
        }

        var usedIds = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var field in fields)
        {
            if (string.IsNullOrWhiteSpace(field.Label))
            {
                return BadRequest(new { message = "Every form field must have a label." });
            }

            if (!AllowedFieldTypes.TryGetValue(field.Type?.Trim() ?? string.Empty, out var normalizedType))
            {
                return BadRequest(new { message = $"Unsupported field type '{field.Type}'." });
            }

            field.Type = normalizedType;
            field.Label = field.Label.Trim();
            field.Placeholder = string.IsNullOrWhiteSpace(field.Placeholder) ? null : field.Placeholder.Trim();

            var candidateId = string.IsNullOrWhiteSpace(field.Id)
                ? $"field_{Guid.NewGuid():N}"[..14]
                : field.Id.Trim();
            while (!usedIds.Add(candidateId))
            {
                candidateId = $"{candidateId}_{Guid.NewGuid().ToString("N")[..4]}";
            }
            field.Id = candidateId;

            if (field.MinLength is < 0)
            {
                return BadRequest(new { message = $"Field '{field.Label}': MinLength cannot be negative." });
            }

            if (field.MinLength.HasValue && field.MaxLength.HasValue && field.MaxLength < field.MinLength)
            {
                return BadRequest(new { message = $"Field '{field.Label}': MaxLength must be greater than or equal to MinLength." });
            }

            if (field.Min.HasValue && field.Max.HasValue && field.Max < field.Min)
            {
                return BadRequest(new { message = $"Field '{field.Label}': Max must be greater than or equal to Min." });
            }

            field.Options = (field.Options ?? new List<string>())
                .Where(o => !string.IsNullOrWhiteSpace(o))
                .Select(o => o.Trim())
                .ToList();

            if (OptionFieldTypes.Contains(field.Type) && field.Options.Count == 0)
            {
                return BadRequest(new { message = $"Field '{field.Label}' ({field.Type}) must include at least one option." });
            }
        }

        ev.FormFieldsJson = JsonSerializer.Serialize(fields, CamelCaseJsonOptions);
        await _dbContext.SaveChangesAsync();

        var registrationCount = await _dbContext.Registrations.CountAsync(r => r.EventId == ev.Id);
        return Ok(MapToDto(ev, registrationCount));
    }

    [HttpGet("{id:int}/tickets")]
    public async Task<ActionResult<List<TicketCategoryDto>>> GetTickets(int id)
    {
        var (_, errorResult) = await FindOwnedEventAsync(id, "You do not have permission to view tickets for this event.");
        if (errorResult is not null)
        {
            return errorResult;
        }

        var tickets = await _dbContext.TicketCategories
            .AsNoTracking()
            .Where(tc => tc.EventId == id)
            .OrderBy(tc => tc.RegStartDate)
            .ThenBy(tc => tc.Id)
            .Select(tc => new TicketCategoryDto
            {
                Id = tc.Id,
                EventId = tc.EventId,
                Name = tc.Name,
                TotalQuantity = tc.TotalQuantity,
                RegisteredCount = tc.RegisteredCount,
                RemainingSeats = Math.Max(0, tc.TotalQuantity - tc.RegisteredCount),
                RegStartDate = tc.RegStartDate,
                RegEndDate = tc.RegEndDate
            })
            .ToListAsync();

        return Ok(tickets);
    }

    [HttpPost("{id:int}/tickets")]
    public async Task<ActionResult<TicketCategoryDto>> CreateTicket(int id, [FromBody] TicketCategoryUpsertDto request)
    {
        var (ev, errorResult) = await FindOwnedEventAsync(id, "You do not have permission to add tickets for this event.");
        if (errorResult is not null || ev is null)
        {
            return errorResult ?? NotFound();
        }

        if (request.RegEndDate < request.RegStartDate)
        {
            return BadRequest(new { message = "Registration end date must be on or after the start date." });
        }

        var existingAllocated = await _dbContext.TicketCategories
            .Where(tc => tc.EventId == id)
            .SumAsync(tc => tc.TotalQuantity);

        if (ev.MaxCapacity > 0 && existingAllocated + request.TotalQuantity > ev.MaxCapacity)
        {
            var available = Math.Max(0, ev.MaxCapacity - existingAllocated);
            return BadRequest(new
            {
                message = $"Total ticket quantity exceeds event max capacity ({ev.MaxCapacity}). Only {available} unallocated seats remain."
            });
        }

        var ticket = new TicketCategory
        {
            EventId = id,
            Name = request.Name.Trim(),
            TotalQuantity = request.TotalQuantity,
            RegisteredCount = 0,
            RegStartDate = request.RegStartDate,
            RegEndDate = request.RegEndDate
        };

        _dbContext.TicketCategories.Add(ticket);
        await _dbContext.SaveChangesAsync();

        return CreatedAtAction(nameof(GetTickets), new { id = ev.Id }, MapToTicketDto(ticket));
    }

    [HttpPut("{id:int}/tickets/{ticketId:int}")]
    public async Task<ActionResult<TicketCategoryDto>> UpdateTicket(int id, int ticketId, [FromBody] TicketCategoryUpsertDto request)
    {
        var (ev, errorResult) = await FindOwnedEventAsync(id, "You do not have permission to update tickets for this event.");
        if (errorResult is not null || ev is null)
        {
            return errorResult ?? NotFound();
        }

        var ticket = await _dbContext.TicketCategories
            .FirstOrDefaultAsync(tc => tc.Id == ticketId && tc.EventId == id);
        if (ticket is null)
        {
            return NotFound(new { message = "Ticket category not found." });
        }

        if (request.RegEndDate < request.RegStartDate)
        {
            return BadRequest(new { message = "Registration end date must be on or after the start date." });
        }

        if (request.TotalQuantity < ticket.RegisteredCount)
        {
            return BadRequest(new
            {
                message = $"Total quantity cannot be less than current registered count ({ticket.RegisteredCount})."
            });
        }

        var otherAllocated = await _dbContext.TicketCategories
            .Where(tc => tc.EventId == id && tc.Id != ticketId)
            .SumAsync(tc => tc.TotalQuantity);

        if (ev.MaxCapacity > 0 && otherAllocated + request.TotalQuantity > ev.MaxCapacity)
        {
            var maxAllowedForTier = Math.Max(0, ev.MaxCapacity - otherAllocated);
            return BadRequest(new
            {
                message = $"Total ticket quantity exceeds event max capacity ({ev.MaxCapacity}). Maximum allowed for this category is {maxAllowedForTier}."
            });
        }

        ticket.Name = request.Name.Trim();
        ticket.TotalQuantity = request.TotalQuantity;
        ticket.RegStartDate = request.RegStartDate;
        ticket.RegEndDate = request.RegEndDate;

        await _dbContext.SaveChangesAsync();

        return Ok(MapToTicketDto(ticket));
    }

    [HttpDelete("{id:int}/tickets/{ticketId:int}")]
    public async Task<ActionResult> DeleteTicket(int id, int ticketId)
    {
        var (_, errorResult) = await FindOwnedEventAsync(id, "You do not have permission to delete tickets for this event.");
        if (errorResult is not null)
        {
            return errorResult;
        }

        var ticket = await _dbContext.TicketCategories
            .FirstOrDefaultAsync(tc => tc.Id == ticketId && tc.EventId == id);
        if (ticket is null)
        {
            return NotFound(new { message = "Ticket category not found." });
        }

        if (ticket.RegisteredCount > 0)
        {
            return BadRequest(new
            {
                message = $"Cannot delete '{ticket.Name}' because {ticket.RegisteredCount} attendee(s) have already registered under this category."
            });
        }

        _dbContext.TicketCategories.Remove(ticket);
        await _dbContext.SaveChangesAsync();

        return NoContent();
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

    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult> UpdateStatus(int id, [FromBody] UpdateEventStatusDto request)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Status))
        {
            return BadRequest(new { message = "Status is required." });
        }

        var (ev, errorResult) = await FindOwnedEventAsync(id, "You do not have permission to change this event's status.");
        if (errorResult is not null || ev is null)
        {
            return errorResult ?? NotFound();
        }

        var status = request.Status.Trim();
        var normalizedStatus = new[] { "Draft", "Published", "Closed", "Cancelled" }
            .FirstOrDefault(s => string.Equals(s, status, StringComparison.OrdinalIgnoreCase));

        if (normalizedStatus is null)
        {
            return BadRequest(new { message = "Status must be 'Draft', 'Published', 'Closed', or 'Cancelled'." });
        }

        ev.Status = normalizedStatus;
        await _dbContext.SaveChangesAsync();

        return Ok(new { status = ev.Status });
    }

    [HttpDelete("{id:int}")]
    public async Task<ActionResult> DeleteEvent(int id)
    {
        var (ev, errorResult) = await FindOwnedEventAsync(id, "You do not have permission to delete this event.");
        if (errorResult is not null || ev is null)
        {
            return errorResult ?? NotFound();
        }

        await using var transaction = await _dbContext.Database.BeginTransactionAsync();
        try
        {
            var registrations = await _dbContext.Registrations
                .Where(r => r.EventId == id)
                .ToListAsync();
            _dbContext.Registrations.RemoveRange(registrations);

            var tickets = await _dbContext.TicketCategories
                .Where(tc => tc.EventId == id)
                .ToListAsync();
            _dbContext.TicketCategories.RemoveRange(tickets);

            _dbContext.Events.Remove(ev);
            await _dbContext.SaveChangesAsync();
            await transaction.CommitAsync();

            _fileUploadService.DeleteByRelativeUrl(ev.BannerUrl);
            _fileUploadService.DeleteByRelativeUrl(ev.LogoUrl);
            return NoContent();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    [HttpGet("{id:int}/registrations")]
    public async Task<ActionResult<EventRegistrationsResponseDto>> GetRegistrations(
        int id,
        [FromQuery] string? search = null,
        [FromQuery] int? ticketCategoryId = null,
        [FromQuery] DateTime? date = null)
    {
        var (ev, errorResult) = await FindOwnedEventAsync(id, "You do not have permission to view registrations for this event.");
        if (errorResult is not null || ev is null)
        {
            return errorResult ?? NotFound();
        }

        var ticketBreakdown = await _dbContext.TicketCategories
            .AsNoTracking()
            .Where(tc => tc.EventId == id)
            .OrderBy(tc => tc.Id)
            .Select(tc => new EventTicketBreakdownDto
            {
                Id = tc.Id,
                Name = tc.Name,
                TotalQuantity = tc.TotalQuantity,
                RegisteredCount = tc.RegisteredCount,
                RemainingSeats = Math.Max(0, tc.TotalQuantity - tc.RegisteredCount)
            })
            .ToListAsync();

        var registrations = await BuildFilteredRegistrationsQuery(id, search, ticketCategoryId, date)
            .Include(r => r.TicketCategory)
            .OrderByDescending(r => r.Id)
            .Select(r => new EventRegistrationDto
            {
                Id = r.Id,
                RegistrationCode = r.RegistrationCode,
                TicketCategoryId = r.TicketCategoryId,
                TicketCategoryName = r.TicketCategory != null ? r.TicketCategory.Name : string.Empty,
                AttendeeName = r.AttendeeName,
                AttendeeEmail = r.AttendeeEmail,
                AttendeePhone = r.AttendeePhone,
                ResponsesJson = r.ResponsesJson,
                CreatedAt = r.CreatedAt
            })
            .ToListAsync();

        var totalRegistrations = await _dbContext.Registrations.CountAsync(r => r.EventId == id);
        var remainingSeats = ev.MaxCapacity > 0
            ? Math.Max(0, ev.MaxCapacity - totalRegistrations)
            : 0;

        return Ok(new EventRegistrationsResponseDto
        {
            TotalRegistrations = totalRegistrations,
            MaxCapacity = ev.MaxCapacity,
            RemainingSeats = remainingSeats,
            TicketBreakdown = ticketBreakdown,
            Registrations = registrations
        });
    }

    [HttpGet("{id:int}/registrations/export")]
    public async Task<ActionResult> ExportRegistrations(
        int id,
        [FromQuery] string? search = null,
        [FromQuery] int? ticketCategoryId = null,
        [FromQuery] DateTime? date = null)
    {
        var (ev, errorResult) = await FindOwnedEventAsync(id, "You do not have permission to export registrations for this event.");
        if (errorResult is not null || ev is null)
        {
            return errorResult ?? NotFound();
        }

        var registrations = await BuildFilteredRegistrationsQuery(id, search, ticketCategoryId, date)
            .Include(r => r.TicketCategory)
            .OrderByDescending(r => r.Id)
            .ToListAsync();

        var dynamicKeys = new SortedSet<string>(StringComparer.Ordinal);
        var parsedResponses = new Dictionary<int, Dictionary<string, JsonElement>>();

        foreach (var registration in registrations)
        {
            var responses = ParseResponses(registration.ResponsesJson);
            parsedResponses[registration.Id] = responses;
            foreach (var key in responses.Keys)
            {
                if (!string.IsNullOrWhiteSpace(key)) dynamicKeys.Add(key);
            }
        }

        var columns = new List<string>
        {
            "RegistrationCode", "TicketCategory", "AttendeeName", "AttendeeEmail", "AttendeePhone", "RegisteredAt"
        };
        columns.AddRange(dynamicKeys);

        var csv = new StringBuilder();
        AppendCsvRow(csv, columns);

        foreach (var registration in registrations)
        {
            var row = new List<string>
            {
                registration.RegistrationCode,
                registration.TicketCategory?.Name ?? string.Empty,
                registration.AttendeeName,
                registration.AttendeeEmail,
                registration.AttendeePhone,
                NormalizeUtc(registration.CreatedAt).ToString("O")
            };

            foreach (var key in dynamicKeys)
            {
                parsedResponses.TryGetValue(registration.Id, out var responses);
                row.Add(responses is not null && responses.TryGetValue(key, out var value)
                    ? JsonElementToCsvValue(value)
                    : string.Empty);
            }

            AppendCsvRow(csv, row);
        }

        var bytes = new UTF8Encoding(encoderShouldEmitUTF8Identifier: true).GetBytes(csv.ToString());
        return File(bytes, "text/csv", $"{ev.Slug}-participants.csv");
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

    private static TicketCategoryDto MapToTicketDto(TicketCategory tc)
    {
        return new TicketCategoryDto
        {
            Id = tc.Id,
            EventId = tc.EventId,
            Name = tc.Name,
            TotalQuantity = tc.TotalQuantity,
            RegisteredCount = tc.RegisteredCount,
            RemainingSeats = Math.Max(0, tc.TotalQuantity - tc.RegisteredCount),
            RegStartDate = tc.RegStartDate,
            RegEndDate = tc.RegEndDate
        };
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

    private IQueryable<Registration> BuildFilteredRegistrationsQuery(
        int eventId,
        string? search,
        int? ticketCategoryId,
        DateTime? date)
    {
        var query = _dbContext.Registrations
            .AsNoTracking()
            .Where(r => r.EventId == eventId);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(r =>
                r.AttendeeName.ToLower().Contains(term) ||
                r.AttendeeEmail.ToLower().Contains(term) ||
                r.AttendeePhone.ToLower().Contains(term));
        }

        if (ticketCategoryId.HasValue)
        {
            query = query.Where(r => r.TicketCategoryId == ticketCategoryId.Value);
        }

        if (date.HasValue)
        {
            var selectedDate = NormalizeUtc(date.Value).Date;
            var nextDate = selectedDate.AddDays(1);
            query = query.Where(r => r.CreatedAt >= selectedDate && r.CreatedAt < nextDate);
        }

        return query;
    }

    private static Dictionary<string, JsonElement> ParseResponses(string? responsesJson)
    {
        if (string.IsNullOrWhiteSpace(responsesJson))
        {
            return new Dictionary<string, JsonElement>(StringComparer.Ordinal);
        }

        try
        {
            return JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(responsesJson)
                ?? new Dictionary<string, JsonElement>(StringComparer.Ordinal);
        }
        catch
        {
            return new Dictionary<string, JsonElement>(StringComparer.Ordinal);
        }
    }

    private static string JsonElementToCsvValue(JsonElement value)
    {
        return value.ValueKind switch
        {
            JsonValueKind.String => value.GetString() ?? string.Empty,
            JsonValueKind.Null => string.Empty,
            JsonValueKind.Array => string.Join("; ", value.EnumerateArray().Select(JsonElementToCsvValue)),
            JsonValueKind.Object => value.GetRawText(),
            _ => value.ToString()
        };
    }

    private static void AppendCsvRow(StringBuilder csv, IEnumerable<string> values)
    {
        var first = true;
        foreach (var value in values)
        {
            if (!first) csv.Append(',');
            first = false;

            var text = value ?? string.Empty;
            if (text.IndexOfAny(new[] { ',', '"', '\r', '\n' }) >= 0)
            {
                csv.Append('"').Append(text.Replace("\"", "\"\"", StringComparison.Ordinal)).Append('"');
            }
            else
            {
                csv.Append(text);
            }
        }
        csv.AppendLine();
    }

    private static DateTime NormalizeUtc(DateTime value)
    {
        return value.Kind switch
        {
            DateTimeKind.Utc => value,
            DateTimeKind.Local => value.ToUniversalTime(),
            _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
        };
    }
    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NonAlphanumericRegex();

    [GeneratedRegex("^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")]
    private static partial Regex HexColorRegex();
}