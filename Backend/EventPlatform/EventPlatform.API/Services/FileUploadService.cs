namespace EventPlatform.API.Services;

public interface IFileUploadService
{
    Task<(bool Success, string? Url, string? FilePath, string? ErrorMessage)> SaveImageAsync(
        IFormFile file,
        string label,
        CancellationToken cancellationToken = default);

    void DeleteFileIfExists(string? filePath);
    void DeleteByRelativeUrl(string? relativeUrl);
}

public class FileUploadService : IFileUploadService
{
    private static readonly HashSet<string> AllowedImageExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".gif", ".webp"
    };

    private const long MaxImageSizeBytes = 5 * 1024 * 1024;
    private readonly IWebHostEnvironment _environment;

    public FileUploadService(IWebHostEnvironment environment)
    {
        _environment = environment;
    }

    public async Task<(bool Success, string? Url, string? FilePath, string? ErrorMessage)> SaveImageAsync(
        IFormFile file,
        string label,
        CancellationToken cancellationToken = default)
    {
        if (file.Length > MaxImageSizeBytes)
        {
            return (false, null, null, $"{label} file size must not exceed 5 MB.");
        }

        var extension = Path.GetExtension(file.FileName);
        if (string.IsNullOrWhiteSpace(extension) || !AllowedImageExtensions.Contains(extension))
        {
            return (false, null, null, $"Invalid {label.ToLowerInvariant()} image format. Allowed formats: .jpg, .jpeg, .png, .gif, .webp.");
        }

        var uploadsDir = GetUploadsDirectory();
        Directory.CreateDirectory(uploadsDir);

        var uniqueFileName = $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
        var fullPath = Path.Combine(uploadsDir, uniqueFileName);

        await using var stream = new FileStream(fullPath, FileMode.Create);
        await file.CopyToAsync(stream, cancellationToken);

        return (true, $"/uploads/{uniqueFileName}", fullPath, null);
    }

    public void DeleteFileIfExists(string? filePath)
    {
        if (!string.IsNullOrWhiteSpace(filePath) && File.Exists(filePath))
        {
            File.Delete(filePath);
        }
    }

    public void DeleteByRelativeUrl(string? relativeUrl)
    {
        if (string.IsNullOrWhiteSpace(relativeUrl) || !relativeUrl.StartsWith("/uploads/", StringComparison.OrdinalIgnoreCase))
        {
            return;
        }

        var fileName = Path.GetFileName(relativeUrl);
        if (string.IsNullOrWhiteSpace(fileName))
        {
            return;
        }

        var fullPath = Path.Combine(GetUploadsDirectory(), fileName);
        DeleteFileIfExists(fullPath);
    }

    private string GetUploadsDirectory()
    {
        var webRootPath = _environment.WebRootPath
            ?? Path.Combine(_environment.ContentRootPath, "wwwroot");
        return Path.Combine(webRootPath, "uploads");
    }
}
