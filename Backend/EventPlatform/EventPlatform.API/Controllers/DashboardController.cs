using EventPlatform.API.Data;
using EventPlatform.API.DTOs.Dashboard;
using EventPlatform.API.DTOs.Events;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.API.Controllers;

[Route("api/dashboard")]
public class DashboardController : BaseOrgController
{
    private readonly AppDbContext _dbContext;

    public DashboardController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    [HttpGet]
    public async Task<ActionResult<DashboardResponseDto>> GetDashboard()
    {
        var orgId = CurrentOrganizationId;
        var today = DateTime.UtcNow.Date;

        var events = await _dbContext.Events
            .AsNoTracking()
            .Where(e => e.OrganizationId == orgId)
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

        var recentRegistrations = await _dbContext.Registrations
            .AsNoTracking()
            .Where(r => r.Event!.OrganizationId == orgId)
            .OrderByDescending(r => r.CreatedAt)
            .Take(5)
            .Select(r => new RecentRegistrationDto
            {
                Id = r.Id,
                RegistrationCode = r.RegistrationCode,
                EventId = r.EventId,
                EventTitle = r.Event!.Title,
                TicketCategoryName = r.TicketCategory!.Name,
                AttendeeName = r.AttendeeName,
                AttendeeEmail = r.AttendeeEmail,
                CreatedAt = r.CreatedAt
            })
            .ToListAsync();

        var response = new DashboardResponseDto
        {
            TotalEvents = events.Count,
            ActiveEvents = events.Count(e => e.Status == "Published"),
            TotalRegistrations = events.Sum(e => e.RegistrationCount),
            UpcomingEvents = events
                .Where(e => e.Date.Date >= today)
                .OrderBy(e => e.Date)
                .ToList(),
            PastEvents = events
                .Where(e => e.Date.Date < today)
                .OrderByDescending(e => e.Date)
                .ToList(),
            RecentRegistrations = recentRegistrations
        };

        return Ok(response);
    }
}
