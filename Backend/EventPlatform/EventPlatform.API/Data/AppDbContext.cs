using EventPlatform.API.Models;
using Microsoft.EntityFrameworkCore;

namespace EventPlatform.API.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<Organization> Organizations => Set<Organization>();
    public DbSet<Event> Events => Set<Event>();
    public DbSet<TicketCategory> TicketCategories => Set<TicketCategory>();
    public DbSet<Registration> Registrations => Set<Registration>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Organization>(entity =>
        {
            entity.HasIndex(o => o.Email)
                .IsUnique();

            entity.Property(o => o.IsActive)
                .HasDefaultValue(true)
                .HasSentinel(true);

            entity.Property(o => o.CreatedAt)
                .HasDefaultValueSql("GETUTCDATE()");
        });

        modelBuilder.Entity<Event>(entity =>
        {
            entity.HasIndex(e => e.Slug)
                .IsUnique();

            entity.Property(e => e.Status)
                .HasDefaultValue("Draft");

            entity.Property(e => e.LandingPageJson)
                .HasColumnType("nvarchar(max)");

            entity.Property(e => e.FormFieldsJson)
                .HasColumnType("nvarchar(max)");

            entity.Property(e => e.CreatedAt)
                .HasDefaultValueSql("GETUTCDATE()");

            entity.ToTable(t =>
            {
                t.HasCheckConstraint("CK_Events_Mode", "[Mode] IN ('Online', 'Offline')");
                t.HasCheckConstraint("CK_Events_Status", "[Status] IN ('Draft', 'Published', 'Closed', 'Cancelled')");
            });

            entity.HasOne(e => e.Organization)
                .WithMany(o => o.Events)
                .HasForeignKey(e => e.OrganizationId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<TicketCategory>(entity =>
        {
            entity.Property(tc => tc.RegisteredCount)
                .HasDefaultValue(0);

            entity.HasOne(tc => tc.Event)
                .WithMany(e => e.TicketCategories)
                .HasForeignKey(tc => tc.EventId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Registration>(entity =>
        {
            entity.HasIndex(r => r.RegistrationCode)
                .IsUnique();

            entity.Property(r => r.ResponsesJson)
                .HasColumnType("nvarchar(max)");

            entity.Property(r => r.CreatedAt)
                .HasDefaultValueSql("GETUTCDATE()");

            entity.HasOne(r => r.Event)
                .WithMany(e => e.Registrations)
                .HasForeignKey(r => r.EventId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(r => r.TicketCategory)
                .WithMany(tc => tc.Registrations)
                .HasForeignKey(r => r.TicketCategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
