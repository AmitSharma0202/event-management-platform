IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
GO

CREATE TABLE [Organizations] (
    [Id] int NOT NULL IDENTITY,
    [Name] nvarchar(200) NOT NULL,
    [Email] nvarchar(256) NOT NULL,
    [Phone] nvarchar(30) NOT NULL,
    [PasswordHash] nvarchar(max) NOT NULL,
    [LogoUrl] nvarchar(500) NULL,
    [Description] nvarchar(max) NULL,
    [IsActive] bit NOT NULL DEFAULT CAST(1 AS bit),
    [CreatedAt] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
    CONSTRAINT [PK_Organizations] PRIMARY KEY ([Id])
);
GO

CREATE TABLE [Events] (
    [Id] int NOT NULL IDENTITY,
    [OrganizationId] int NOT NULL,
    [Slug] nvarchar(200) NOT NULL,
    [Title] nvarchar(250) NOT NULL,
    [Description] nvarchar(max) NOT NULL,
    [Category] nvarchar(100) NOT NULL,
    [Date] datetime2 NOT NULL,
    [StartTime] nvarchar(20) NOT NULL,
    [EndTime] nvarchar(20) NOT NULL,
    [Mode] nvarchar(20) NOT NULL,
    [Venue] nvarchar(500) NOT NULL,
    [OrganizerName] nvarchar(200) NOT NULL,
    [ContactEmail] nvarchar(256) NOT NULL,
    [ContactPhone] nvarchar(30) NOT NULL,
    [BannerUrl] nvarchar(500) NULL,
    [LogoUrl] nvarchar(500) NULL,
    [Status] nvarchar(20) NOT NULL DEFAULT N'Draft',
    [MaxCapacity] int NOT NULL,
    [LandingPageJson] nvarchar(max) NULL,
    [FormFieldsJson] nvarchar(max) NULL,
    [CreatedAt] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
    CONSTRAINT [PK_Events] PRIMARY KEY ([Id]),
    CONSTRAINT [CK_Events_Mode] CHECK ([Mode] IN ('Online', 'Offline')),
    CONSTRAINT [CK_Events_Status] CHECK ([Status] IN ('Draft', 'Published', 'Closed')),
    CONSTRAINT [FK_Events_Organizations_OrganizationId] FOREIGN KEY ([OrganizationId]) REFERENCES [Organizations] ([Id]) ON DELETE CASCADE
);
GO

CREATE TABLE [TicketCategories] (
    [Id] int NOT NULL IDENTITY,
    [EventId] int NOT NULL,
    [Name] nvarchar(150) NOT NULL,
    [TotalQuantity] int NOT NULL,
    [RegisteredCount] int NOT NULL DEFAULT 0,
    [RegStartDate] datetime2 NOT NULL,
    [RegEndDate] datetime2 NOT NULL,
    CONSTRAINT [PK_TicketCategories] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_TicketCategories_Events_EventId] FOREIGN KEY ([EventId]) REFERENCES [Events] ([Id]) ON DELETE CASCADE
);
GO

CREATE TABLE [Registrations] (
    [Id] int NOT NULL IDENTITY,
    [RegistrationCode] nvarchar(64) NOT NULL,
    [EventId] int NOT NULL,
    [TicketCategoryId] int NOT NULL,
    [AttendeeName] nvarchar(200) NOT NULL,
    [AttendeeEmail] nvarchar(256) NOT NULL,
    [AttendeePhone] nvarchar(30) NOT NULL,
    [ResponsesJson] nvarchar(max) NOT NULL,
    [CreatedAt] datetime2 NOT NULL DEFAULT (GETUTCDATE()),
    CONSTRAINT [PK_Registrations] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Registrations_Events_EventId] FOREIGN KEY ([EventId]) REFERENCES [Events] ([Id]) ON DELETE NO ACTION,
    CONSTRAINT [FK_Registrations_TicketCategories_TicketCategoryId] FOREIGN KEY ([TicketCategoryId]) REFERENCES [TicketCategories] ([Id]) ON DELETE NO ACTION
);
GO

CREATE INDEX [IX_Events_OrganizationId] ON [Events] ([OrganizationId]);
GO

CREATE UNIQUE INDEX [IX_Events_Slug] ON [Events] ([Slug]);
GO

CREATE UNIQUE INDEX [IX_Organizations_Email] ON [Organizations] ([Email]);
GO

CREATE INDEX [IX_Registrations_EventId] ON [Registrations] ([EventId]);
GO

CREATE UNIQUE INDEX [IX_Registrations_RegistrationCode] ON [Registrations] ([RegistrationCode]);
GO

CREATE INDEX [IX_Registrations_TicketCategoryId] ON [Registrations] ([TicketCategoryId]);
GO

CREATE INDEX [IX_TicketCategories_EventId] ON [TicketCategories] ([EventId]);
GO

INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
VALUES (N'20261209095635_InitialCreate', N'8.0.34');
GO

COMMIT;
GO

