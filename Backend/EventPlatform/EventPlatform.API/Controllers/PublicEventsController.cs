using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using EventPlatform.API.Data;
using EventPlatform.API.DTOs.Events;
using EventPlatform.API.DTOs.Public;
using EventPlatform.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MimeKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MailKit;

namespace EventPlatform.API.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/public/events")]
public class PublicEventsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly ILogger<PublicEventsController> _logger;

    private static readonly Regex PhoneRegex = new(@"^[+]?[-0-9()\s]{7,30}$", RegexOptions.Compiled);
    private static readonly Regex CodeCharactersRegex = new(@"[A-Z0-9]", RegexOptions.Compiled);

    public PublicEventsController(
        AppDbContext context,
        IConfiguration configuration,
        ILogger<PublicEventsController> logger)
    {
        _context = context;
        _configuration = configuration;
        _logger = logger;
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<PublicEventDto>> GetPublishedEvent(string slug)
    {
        if (string.IsNullOrWhiteSpace(slug))
        {
            return NotFound(new { message = "Event not found." });
        }

        var ev = await _context.Events
            .Include(e => e.Organization)
            .Include(e => e.TicketCategories)
            .AsNoTracking()
            .FirstOrDefaultAsync(e => e.Slug == slug.Trim());

        if (ev is null)
        {
            return NotFound(new { message = "Event not found." });
        }

        if (!string.Equals(ev.Status, "Published", StringComparison.OrdinalIgnoreCase))
        {
            return NotFound(new { message = "This event is not currently published." });
        }

        var totalRegistrations = await _context.Registrations.CountAsync(r => r.EventId == ev.Id);
        var utcNow = DateTime.UtcNow;

        var ticketDtos = ev.TicketCategories
            .Select(tc =>
            {
                var remaining = Math.Max(0, tc.TotalQuantity - tc.RegisteredCount);
                var start = NormalizeUtc(tc.RegStartDate);
                var end = NormalizeUtc(tc.RegEndDate);
                return new PublicTicketCategoryDto
                {
                    Id = tc.Id,
                    Name = tc.Name,
                    TotalQuantity = tc.TotalQuantity,
                    RegisteredCount = tc.RegisteredCount,
                    RemainingSeats = remaining,
                    RegStartDate = tc.RegStartDate,
                    RegEndDate = tc.RegEndDate,
                    IsAvailable = remaining > 0 && utcNow >= start && utcNow <= end
                };
            })
            .OrderBy(t => t.RegStartDate)
            .ToList();

        int? eventRemainingSeats = ev.MaxCapacity > 0
            ? Math.Max(0, ev.MaxCapacity - totalRegistrations)
            : null;

        return Ok(new PublicEventDto
        {
            Id = ev.Id,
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
            MaxCapacity = ev.MaxCapacity,
            TotalRegistrations = totalRegistrations,
            RemainingSeats = eventRemainingSeats,
            LandingPageJson = ev.LandingPageJson,
            FormFieldsJson = ev.FormFieldsJson,
            Organization = new PublicEventOrganizationDto
            {
                Name = ev.Organization?.Name ?? ev.OrganizerName,
                LogoUrl = ev.Organization?.LogoUrl
            },
            TicketCategories = ticketDtos
        });
    }

    [HttpPost("{slug}/register")]
    public async Task<ActionResult<PublicRegistrationResponse>> Register(
        string slug,
        [FromBody] PublicRegistrationRequest request)
    {
        if (string.IsNullOrWhiteSpace(slug))
        {
            return NotFound(new { message = "Event not found." });
        }

        if (request is null)
        {
            return BadRequest(new { message = "Registration details are required." });
        }

        if (string.IsNullOrWhiteSpace(request.AttendeeName))
        {
            return BadRequest(new { message = "Attendee name is required." });
        }

        if (!IsValidEmail(request.AttendeeEmail))
        {
            return BadRequest(new { message = "A valid attendee email address is required." });
        }

        if (string.IsNullOrWhiteSpace(request.AttendeePhone) || !PhoneRegex.IsMatch(request.AttendeePhone.Trim()))
        {
            return BadRequest(new { message = "A valid attendee phone number is required." });
        }

        var ev = await _context.Events
            .Include(e => e.Organization)
            .FirstOrDefaultAsync(e => e.Slug == slug.Trim());

        if (ev is null)
        {
            return NotFound(new { message = "Event not found." });
        }

        if (!string.Equals(ev.Status, "Published", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new { message = "Registration is unavailable because this event is not published." });
        }

        var fieldValidationError = ValidateDynamicFields(ev.FormFieldsJson, request.Responses);
        if (fieldValidationError is not null)
        {
            return BadRequest(new { message = fieldValidationError });
        }

        await using var transaction = await _context.Database.BeginTransactionAsync();

        try
        {
            var liveEvent = await _context.Events
                .FirstOrDefaultAsync(e => e.Id == ev.Id);

            if (liveEvent is null || !string.Equals(liveEvent.Status, "Published", StringComparison.OrdinalIgnoreCase))
            {
                await transaction.RollbackAsync();
                return BadRequest(new { message = "Registration is unavailable because this event is not published." });
            }

            var ticket = await _context.TicketCategories
                .FirstOrDefaultAsync(tc => tc.Id == request.TicketCategoryId && tc.EventId == liveEvent.Id);

            if (ticket is null)
            {
                await transaction.RollbackAsync();
                return BadRequest(new { message = "The selected ticket category is invalid for this event." });
            }

            var utcNow = DateTime.UtcNow;
            if (utcNow < NormalizeUtc(ticket.RegStartDate))
            {
                await transaction.RollbackAsync();
                return BadRequest(new { message = "Registration for this ticket category has not started yet." });
            }

            if (utcNow > NormalizeUtc(ticket.RegEndDate))
            {
                await transaction.RollbackAsync();
                return BadRequest(new { message = "Registration for this ticket category has expired." });
            }

            if (ticket.RegisteredCount >= ticket.TotalQuantity)
            {
                await transaction.RollbackAsync();
                return BadRequest(new { message = $"The '{ticket.Name}' ticket category is sold out." });
            }

            if (liveEvent.MaxCapacity > 0)
            {
                var eventRegistrationCount = await _context.Registrations.CountAsync(r => r.EventId == liveEvent.Id);
                if (eventRegistrationCount >= liveEvent.MaxCapacity)
                {
                    await transaction.RollbackAsync();
                    return BadRequest(new { message = "This event has reached maximum capacity." });
                }
            }

            var registrationCode = await GenerateUniqueRegistrationCodeAsync(liveEvent.Id);
            ticket.RegisteredCount += 1;

            var responsesJson = JsonSerializer.Serialize(request.Responses ?? new Dictionary<string, JsonElement>(), CamelCaseJsonOptions);
            var registration = new Registration
            {
                RegistrationCode = registrationCode,
                EventId = liveEvent.Id,
                TicketCategoryId = ticket.Id,
                AttendeeName = request.AttendeeName.Trim(),
                AttendeeEmail = request.AttendeeEmail.Trim(),
                AttendeePhone = request.AttendeePhone.Trim(),
                ResponsesJson = responsesJson,
                CreatedAt = DateTime.UtcNow
            };

            _context.Registrations.Add(registration);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            await TrySendConfirmationEmailAsync(liveEvent, ticket, registration);

            return StatusCode(StatusCodes.Status201Created, new PublicRegistrationResponse
            {
                RegistrationCode = registrationCode,
                EventTitle = liveEvent.Title,
                TicketCategoryName = ticket.Name,
                AttendeeName = registration.AttendeeName,
                AttendeeEmail = registration.AttendeeEmail
            });
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    private async Task TrySendConfirmationEmailAsync(Event ev, TicketCategory ticket, Registration registration)
    {
        var host = _configuration["Smtp:Host"];
        var fromAddress = _configuration["Smtp:FromAddress"];
        var fromName = _configuration["Smtp:FromName"] ?? ev.OrganizerName;

        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(fromAddress))
        {
            _logger.LogWarning("SMTP is not configured. Registration confirmation email will not be sent for {RegistrationCode}.", registration.RegistrationCode);
            return;
        }

        try
        {
            var message = new MimeMessage();
            message.From.Add(new MailboxAddress(fromName, fromAddress));
            message.To.Add(MailboxAddress.Parse(registration.AttendeeEmail));
            message.Subject = $"Registration confirmed: {ev.Title}";

            var venue = WebUtility.HtmlEncode(ev.Venue);
            var title = WebUtility.HtmlEncode(ev.Title);
            var ticketName = WebUtility.HtmlEncode(ticket.Name);
            var attendee = WebUtility.HtmlEncode(registration.AttendeeName);
            var code = WebUtility.HtmlEncode(registration.RegistrationCode);

            var body = new BodyBuilder
            {
                HtmlBody = "<!doctype html><html><body style=\"font-family:Arial,sans-serif;color:#1e293b;margin:0;padding:24px;background:#f8fafc\">" +
                    "<div style=\"max-width:620px;margin:auto;background:#ffffff;border-radius:12px;padding:28px;border:1px solid #e2e8f0\">" +
                    "<h1 style=\"margin-top:0;color:#4f46e5\">You're registered!</h1>" +
                    $"<p>Hi {attendee},</p><p>Your registration for <strong>{title}</strong> is confirmed.</p>" +
                    "<table style=\"width:100%;border-collapse:collapse\">" +
                    $"<tr><td style=\"padding:8px 0;color:#64748b\">Date</td><td style=\"padding:8px 0\"><strong>{ev.Date:dddd, MMMM d, yyyy}</strong></td></tr>" +
                    $"<tr><td style=\"padding:8px 0;color:#64748b\">Time</td><td style=\"padding:8px 0\"><strong>{WebUtility.HtmlEncode(ev.StartTime)} - {WebUtility.HtmlEncode(ev.EndTime)}</strong></td></tr>" +
                    $"<tr><td style=\"padding:8px 0;color:#64748b\">Venue</td><td style=\"padding:8px 0\"><strong>{venue}</strong></td></tr>" +
                    $"<tr><td style=\"padding:8px 0;color:#64748b\">Ticket</td><td style=\"padding:8px 0\"><strong>{ticketName}</strong></td></tr>" +
                    "</table>" +
                    "<div style=\"margin-top:18px;padding:16px;border-radius:8px;background:#eef2ff;text-align:center\">" +
                    "<div style=\"font-size:12px;color:#64748b\">Registration Code</div>" +
                    $"<div style=\"font-size:22px;font-weight:bold;letter-spacing:1px;color:#312e81\">{code}</div>" +
                    "</div></div></body></html>"
            };
            message.Body = body.ToMessageBody();

            var port = int.TryParse(_configuration["Smtp:Port"], out var configuredPort) ? configuredPort : 587;
            using var client = new SmtpClient();
            var useSsl = bool.TryParse(_configuration["Smtp:UseSsl"], out var configuredSsl) ? configuredSsl : true;
            await client.ConnectAsync(host, port, useSsl ? SecureSocketOptions.StartTls : SecureSocketOptions.None);

            var username = _configuration["Smtp:Username"];
            var password = _configuration["Smtp:Password"];
            if (!string.IsNullOrWhiteSpace(username))
            {
                await client.AuthenticateAsync(username, password ?? string.Empty);
            }

            // Explicit FormatOptions overload avoids the ISendRequest overload resolution error.
            await client.SendAsync(FormatOptions.Default, message, CancellationToken.None);
            await client.DisconnectAsync(true);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "SMTP confirmation email could not be sent for registration {RegistrationCode}.", registration.RegistrationCode);
        }
    }

    private async Task<string> GenerateUniqueRegistrationCodeAsync(int eventId)
    {
        const string alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        for (var attempt = 0; attempt < 20; attempt++)
        {
            var bytes = new byte[6];
            System.Security.Cryptography.RandomNumberGenerator.Fill(bytes);
            var chars = new char[6];
            for (var i = 0; i < chars.Length; i++) chars[i] = alphabet[bytes[i] % alphabet.Length];

            var code = $"EVT-{DateTime.UtcNow.Year}-{new string(chars)}";
            if (!await _context.Registrations.AnyAsync(r => r.RegistrationCode == code))
            {
                return code;
            }
        }

        throw new InvalidOperationException("Could not generate a unique registration code.");
    }

    private static bool IsValidEmail(string? email)
    {
        if (string.IsNullOrWhiteSpace(email)) return false;
        try
        {
            var parsed = new System.Net.Mail.MailAddress(email.Trim());
            return string.Equals(parsed.Address, email.Trim(), StringComparison.OrdinalIgnoreCase);
        }
        catch
        {
            return false;
        }
    }

    private static string? ValidateDynamicFields(string? formFieldsJson, Dictionary<string, JsonElement>? responses)
    {
        if (string.IsNullOrWhiteSpace(formFieldsJson)) return null;

        List<FormFieldDto>? fields;
        try
        {
            fields = JsonSerializer.Deserialize<List<FormFieldDto>>(formFieldsJson, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });
        }
        catch
        {
            return "The event's registration form configuration is invalid.";
        }

        if (fields is null) return null;
        var answers = responses ?? new Dictionary<string, JsonElement>();

        foreach (var field in fields)
        {
            if (!TryGetAnswer(answers, field.Id, field.Label, out var answer))
            {
                if (field.Required) return $"'{field.Label}' is required.";
                continue;
            }

            var text = GetAnswerText(answer);
            if (string.IsNullOrWhiteSpace(text))
            {
                if (field.Required) return $"'{field.Label}' is required.";
                continue;
            }

            var type = field.Type?.Trim().ToLowerInvariant();
            if (type is "email" && !IsValidEmail(text))
            {
                return $"'{field.Label}' must be a valid email address.";
            }

            if (type is "phone" && !PhoneRegex.IsMatch(text))
            {
                return $"'{field.Label}' must be a valid phone number.";
            }

            if (type is "number" && (!double.TryParse(text, out var number) ||
                (field.Min.HasValue && number < field.Min.Value) ||
                (field.Max.HasValue && number > field.Max.Value)))
            {
                return $"'{field.Label}' must be a valid number within the allowed range.";
            }

            if (type is "date" && !DateTime.TryParse(text, out _))
            {
                return $"'{field.Label}' must be a valid date.";
            }

            if (field.MinLength.HasValue && text.Length < field.MinLength.Value)
            {
                return $"'{field.Label}' must contain at least {field.MinLength.Value} characters.";
            }

            if (field.MaxLength.HasValue && text.Length > field.MaxLength.Value)
            {
                return $"'{field.Label}' must contain no more than {field.MaxLength.Value} characters.";
            }

            if (type is "dropdown" or "radio")
            {
                if (!field.Options.Any(o => string.Equals(o.Trim(), text.Trim(), StringComparison.OrdinalIgnoreCase)))
                {
                    return $"'{field.Label}' contains an invalid option.";
                }
            }

            if (type is "checkbox")
            {
                var selected = answer.ValueKind == JsonValueKind.Array
                    ? answer.EnumerateArray().Select(v => v.ValueKind == JsonValueKind.String ? v.GetString() ?? "" : v.ToString()).ToArray()
                    : text.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

                if (selected.Any(value => !field.Options.Any(option => string.Equals(option.Trim(), value.Trim(), StringComparison.OrdinalIgnoreCase))))
                {
                    return $"'{field.Label}' contains an invalid option.";
                }
            }
        }

        return null;
    }

    private static bool TryGetAnswer(
        Dictionary<string, JsonElement> answers,
        string fieldId,
        string fieldLabel,
        out JsonElement answer)
    {
        foreach (var pair in answers)
        {
            if (string.Equals(pair.Key, fieldId, StringComparison.OrdinalIgnoreCase) ||
                string.Equals(pair.Key, fieldLabel, StringComparison.OrdinalIgnoreCase))
            {
                answer = pair.Value;
                return true;
            }
        }

        answer = default;
        return false;
    }

    private static string GetAnswerText(JsonElement answer)
    {
        return answer.ValueKind switch
        {
            JsonValueKind.String => answer.GetString() ?? string.Empty,
            JsonValueKind.Number or JsonValueKind.True or JsonValueKind.False => answer.ToString(),
            JsonValueKind.Array => string.Join(",", answer.EnumerateArray().Select(v => v.GetString() ?? v.ToString())),
            _ => string.Empty
        };
    }

    private static DateTime NormalizeUtc(DateTime value)
    {
        return value.Kind == DateTimeKind.Utc ? value : value.ToUniversalTime();
    }

    private static readonly JsonSerializerOptions CamelCaseJsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true
    };
}