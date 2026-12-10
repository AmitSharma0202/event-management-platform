Event Management & Registration Platform

A multi-tenant full-stack web application where organizations sign up, create events, customize no-code event landing pages, configure dynamic registration forms and free ticket categories, publish public event links, and manage participants from a centralized dashboard.

1. Tech Stack & Rationale


Layer	Technology	Rationale
Backend API
	ASP.NET Core Web API (.NET 8+)	Provides strong static typing, built-in Dependency Injection, clean JWT authentication middleware, and high-performance REST endpoints.
Frontend UI
	Angular (Standalone Components) + Tailwind CSS	Angular Reactive Forms (FormBuilder / FormArray) provide structured state management and validation for the dynamic form builder and public registration renderer, while Tailwind CSS enables fast, responsive styling across mobile, tablet, and desktop.
Database
	Microsoft SQL Server + Entity Framework Core (Code-First)	Relational foreign keys and ACID database transactions prevent ticket overbooking under concurrent registrations, while nvarchar(max) JSON columns cleanly store flexible landing page layouts and dynamic form field schemas without rigid schema migrations.
Authentication
	JWT Bearer Tokens + BCrypt.Net	Stateless token authentication secures API routes while hashing organization passwords with salted BCrypt.
Email & Storage
	MailKit (SMTP) & Local Static Storage (wwwroot/uploads)	Lightweight email delivery for registration confirmations and zero-dependency local image uploads for organization logos, event banners, and landing page media.


2. Database Schema & ER Diagram

The database uses a normalized relational design for organizations, events, ticket categories, and registrations, paired with structured JSON storage for customizable landing page blocks and dynamic form fields.
Show Code
Download diagram SVG
(A full SQL DDL script is also available in database/schema.sql.)

3. Local Setup Instructions


Prerequisites

• .NET SDK 8.0 or later
• Node.js (v18+) & Angular CLI
• SQL Server (Express, Developer Edition, or LocalDB)

Step 1: Clone the Repository

bash
git clone https://github.com/AmitSharma0202/event-management-platform.git
cd event-management-platform
Use code with caution.

Step 2: Configure & Run the Backend (backend/)

1. Navigate to the backend folder:bash
cd backend
Use code with caution.
2. Copy appsettings.example.json to appsettings.Development.json and update your SQL Server connection string, JWT secret key, and SMTP credentials:json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost\\SQLEXPRESS;Database=EventPlatformDb;Trusted_Connection=True;TrustServerCertificate=True;"
  },
  "Jwt": {
    "Key": "ReplaceWithASecureLongRandomSecretKey32CharsMin!",
    "Issuer": "EventPlatformApi",
    "Audience": "EventPlatformClient"
  },
  "Smtp": {
    "Host": "smtp.gmail.com",
    "Port": "587",
    "Username": "your-email@gmail.com",
    "Password": "your-app-password",
    "FromEmail": "your-email@gmail.com"
  }
}
Use code with caution.
3. Apply Entity Framework Core migrations to automatically create the database and tables:bash
dotnet ef database update
Use code with caution.
4. Start the API server:bash
dotnet run
Use code with caution.
(The API runs on the HTTP port configured in backend/Properties/launchSettings.json, e.g., http://localhost:5000.)

Step 3: Configure & Run the Frontend (frontend/)

1. Open a second terminal and navigate to frontend:bash
cd frontend
Use code with caution.
2. Install dependencies:bash
npm install
Use code with caution.
3. Verify src/environments/environment.ts points to your running backend API URL (http://localhost:5000/api), then start the Angular dev server:bash
ng serve
Use code with caution.
4. Open http://localhost:4200 in your browser.

4. Test Credentials

Use the following pre-registered organization account to test the dashboard and event management workflows (or register a new organization via /register):
• Login URL: http://localhost:4200/login
• Email: skora1@gmail.com
• Password: 123456

5. Features Status


Completed (Core Modules 1–9)

• Module 1 — Organization Registration & Auth: Sign-up with logo upload, BCrypt password hashing, JWT login/logout, and strict server-side multi-tenant isolation (CurrentOrganizationId enforced on all protected routes).
• Module 2 — Organization Dashboard: Live KPI cards (total events, active events, total registrations), upcoming/past event lists, recent registrations feed, and quick event creation.
• Module 3 — Event Creation: Full event metadata, online/offline mode toggle, banner/logo uploads, and automatic unique URL slug generation.
• Module 4 — Landing Page Builder: 2 selectable layout templates (Modern & Classic), color and font customization, custom headings/highlights, image uploads, add/remove/reorder sections (About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact), and live preview mode.
• Module 5 — Dynamic Registration Form Builder: Add/remove/reorder custom fields (text, textarea, email, phone, number, dropdown, radio, checkbox, date), toggle mandatory/optional flags, configure options, and validate on both client and server.
• Module 6 — Ticket Categories & Capacity: Multiple free ticket categories per event with quantity caps, event max capacity enforcement, registration start/end date windows, and automatic closure when sold out or expired.
• Module 7 — Publishing & Public Link: Public /event/:slug URL accessible without login, plus publish/unpublish/close controls.
• Module 8 — Participant Registration: Transactional seat reservation to prevent overbooking, unique RegistrationCode generation, confirmation screen, and SMTP confirmation email.
• Module 9 — Event Management Dashboard: Per-event and per-ticket stats, participant search (name/email/phone), filters (ticket category & date), full response viewer, and CSV export.

Skipped / Future Improvements

• Module 10 (Platform Admin Panel): Prioritized completing and hardening all 9 Core modules end-to-end within the 3-day window.
• Bonus QR Code Ticket PDF & Drag-and-Drop Builder: Implemented accessible Up/Down section reordering and unique text registration codes to ensure reliability across devices.

6. Assumptions Made

1. Free Registrations Only: Per the assignment specification, no payment gateway is integrated; all ticket categories represent free passes with quantity and date-window controls.
2. Server-Side Isolation: Every organization endpoint derives OrganizationId exclusively from the verified JWT claim rather than trusting client-supplied IDs.
3. Graceful SMTP Fallback: If local SMTP credentials are not configured in appsettings.Development.json, participant registration still completes cleanly and logs the confirmation email payload to the backend console so local evaluation is never blocked.
4. Standard Participant Identifiers: Every dynamic registration form collects Full Name, Email, and Phone alongside custom organizer-defined fields so participants can be reliably searched and contacted.