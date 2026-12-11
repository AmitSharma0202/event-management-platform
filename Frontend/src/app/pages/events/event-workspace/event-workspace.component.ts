import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EventItem } from '../../../core/models/event.models';
import { EventService } from '../../../core/services/event.service';
import { extractApiErrorMessage } from '../../../core/utils/http-error.util';
import { EventFormComponent } from '../event-form.component';
import { LandingPageBuilderComponent } from '../landing-page-builder/landing-page-builder.component';
import { RegistrationFormComponent } from './registration-form.component';
import { EventTicketsComponent } from './tickets.component';
import { RegistrationsSettingsComponent } from './registrations-settings.component';

export type WorkspaceTab =
  | 'basic'
  | 'landing-page'
  | 'registration-form'
  | 'tickets'
  | 'registrations';

@Component({
  selector: 'app-event-workspace',
  standalone: true,
  imports: [RouterLink, DatePipe, EventFormComponent, LandingPageBuilderComponent, RegistrationFormComponent, EventTicketsComponent, RegistrationsSettingsComponent],
  templateUrl: './event-workspace.component.html',
  styleUrl: './event-workspace.component.css',
})
export class EventWorkspaceComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly eventService = inject(EventService);

  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly createdBanner = signal(false);
  readonly event = signal<EventItem | null>(null);
  readonly activeTab = signal<WorkspaceTab>('basic');

  readonly tabs: { id: WorkspaceTab; label: string }[] = [
    { id: 'basic', label: 'Basic Details' },
    { id: 'landing-page', label: 'Landing Page Builder' },
    { id: 'registration-form', label: 'Registration Form' },
    { id: 'tickets', label: 'Tickets' },
    { id: 'registrations', label: 'Registrations & Settings' },
  ];

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const eventId = Number(idParam);

    if (!Number.isInteger(eventId) || eventId <= 0) {
      this.isLoading.set(false);
      this.errorMessage.set('Invalid event ID.');
      return;
    }

    const createdParam = this.route.snapshot.queryParamMap.get('created');
    if (createdParam === 'true') {
      this.createdBanner.set(true);
      this.activeTab.set('landing-page');
    }

    const tabParam = this.route.snapshot.queryParamMap.get('tab') as WorkspaceTab | null;
    if (tabParam && this.tabs.some((t) => t.id === tabParam)) {
      this.activeTab.set(tabParam);
    }

    this.eventService.getEventById(eventId).subscribe({
      next: (ev) => {
        this.event.set(ev);
        this.isLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to load event workspace.'));
      },
    });
  }

  selectTab(tab: WorkspaceTab): void {
    this.activeTab.set(tab);
  }

  onEventUpdated(updated: EventItem): void {
    this.event.set(updated);
  }

  statusBadgeClass(status: string): string {
    const base = 'rounded-full px-2.5 py-0.5 text-xs font-semibold ';
    if (status === 'Published') {
      return base + 'bg-emerald-50 text-emerald-700';
    }
    if (status === 'Closed') {
      return base + 'bg-rose-50 text-rose-700';
    }
    return base + 'bg-amber-50 text-amber-700';
  }
}
