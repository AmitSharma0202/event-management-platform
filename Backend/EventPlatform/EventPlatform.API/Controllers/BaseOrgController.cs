using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EventPlatform.API.Controllers;

[ApiController]
[Authorize]
public abstract class BaseOrgController : ControllerBase
{
    /// <summary>
    /// Gets the authenticated organization's ID from the JWT OrganizationId claim.
    /// </summary>
    protected int CurrentOrganizationId
    {
        get
        {
            var claimValue = User.FindFirstValue("OrganizationId");
            if (string.IsNullOrWhiteSpace(claimValue) || !int.TryParse(claimValue, out var organizationId) || organizationId <= 0)
            {
                throw new UnauthorizedAccessException("OrganizationId claim is missing or invalid.");
            }

            return organizationId;
        }
    }
}
