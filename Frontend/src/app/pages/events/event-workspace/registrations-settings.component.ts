import { CommonModule, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Input, OnChanges, SimpleChanges, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  EventItem,
  EventRegistration,
  EventRegistrationsResponse,
} from '../../../core/models/event.models';
import { EventService } from '../../../core/services/event.service';
import { extractApiErrorMessage } from '../../../core/utils/http-error.util';

@Component({
  selector: 'app-registrations-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './registrations-settings.component.html',
  styleUrl: './registrations-settings.component.css',
})
export class RegistrationsSettingsComponent implements OnChanges {
  private readonly eventService = inject(EventService);
  private readonly router = inject(Router);

  @Input({ required: true }) event!: EventItem;

  readonly isLoading = signal(false);
  readonly isStatusSaving = signal(false);
  readonly isExporting = signal(false);
  readonly copied = signal(false);
  readonly successMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly response = signal<EventRegistrationsResponse | null>(null);
  readonly selectedRegistration = signal<EventRegistration | null>(null);

  search = '';
  ticketCategoryId: number | null = null;
  registrationDate = '';
  private initializedForEventId: number | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['event'] && this.event && this.initializedForEventId !== this.event.id) {
      this.initializedForEventId = this.event.id;
      this.loadRegistrations();
    }
  }

  get publicUrl(): string {
    return `http://localhost:4200/event/${this.event?.slug ?? ''}`;
  }

  loadRegistrations(): void {
    if (!this.event) return;
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.eventService
      .getRegistrations(this.event.id, this.search, this.ticketCategoryId, this.registrationDate)
      .subscribe({
        next: (data) => {
          this.response.set(data);
          this.isLoading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.isLoading.set(false);
          this.errorMessage.set(extractApiErrorMessage(err, 'Failed to load registrations.'));
        },
      });
  }

  updateStatus(status: EventItem['status']): void {
    this.isStatusSaving.set(true);
    this.successMessage.set(null);
    this.errorMessage.set(null);

    this.eventService.updateStatus(this.event.id, status).subscribe({
      next: (result) => {
        this.event.status = result.status as EventItem['status'];
        this.isStatusSaving.set(false);
        this.successMessage.set(`Event status changed to ${result.status}.`);
      },
      error: (err: HttpErrorResponse) => {
        this.isStatusSaving.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to update event status.'));
      },
    });
  }

  deleteEvent(): void {
    if (!confirm(`Delete "${this.event.title}" and all of its registrations? This cannot be undone.`)) {
      return;
    }

    this.isStatusSaving.set(true);
    this.errorMessage.set(null);
    this.eventService.deleteEvent(this.event.id).subscribe({
      next: () => void this.router.navigate(['/dashboard']),
      error: (err: HttpErrorResponse) => {
        this.isStatusSaving.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to delete event.'));
      },
    });
  }

  async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.publicUrl);
      this.copied.set(true);
      window.setTimeout(() => this.copied.set(false), 2000);
    } catch {
      this.errorMessage.set('Could not copy the public event link.');
    }
  }

  exportCsv(): void {
    this.isExporting.set(true);
    this.errorMessage.set(null);

    this.eventService
      .exportRegistrations(this.event.id, this.search, this.ticketCategoryId, this.registrationDate)
      .subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = `${this.event.slug}-participants.csv`;
          anchor.click();
          URL.revokeObjectURL(url);
          this.isExporting.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.isExporting.set(false);
          this.errorMessage.set(extractApiErrorMessage(err, 'Failed to export participants.'));
        },
      });
  }

  openDetails(registration: EventRegistration): void {
    this.selectedRegistration.set(registration);
  }

  closeDetails(): void {
    this.selectedRegistration.set(null);
  }

  dynamicAnswers(registration: EventRegistration): { key: string; value: string }[] {
    if (!registration.responsesJson) return [];
    try {
      const parsed = JSON.parse(registration.responsesJson) as Record<string, unknown>;
      return Object.entries(parsed).map(([key, value]) => ({
        key,
        value: this.formatAnswer(value),
      }));
    } catch {
      return [{ key: 'Responses', value: registration.responsesJson }];
    }
  }

  private formatAnswer(value: unknown): string {
    if (Array.isArray(value)) return value.join(', ');
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }
}
