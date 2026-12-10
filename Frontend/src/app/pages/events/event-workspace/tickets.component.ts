import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Input, OnChanges, SimpleChanges, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EventItem, TicketCategory } from '../../../core/models/event.models';
import { EventService } from '../../../core/services/event.service';
import { extractApiErrorMessage } from '../../../core/utils/http-error.util';

@Component({
  selector: 'app-event-tickets',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './tickets.component.html',
  styleUrl: './tickets.component.css',
})
export class EventTicketsComponent implements OnChanges {
  private readonly eventService = inject(EventService);
  private readonly fb = inject(FormBuilder);

  @Input({ required: true }) event!: EventItem;

  readonly tickets = signal<TicketCategory[]>([]);
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly showForm = signal(false);
  readonly successMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    totalQuantity: [1, [Validators.required, Validators.min(1)]],
    regStartDate: ['', Validators.required],
    regEndDate: ['', Validators.required],
  });

  private initializedForEventId: number | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['event'] && this.event && this.initializedForEventId !== this.event.id) {
      this.initializedForEventId = this.event.id;
      this.loadTickets();
    }
  }

  get allocatedSeats(): number {
    return this.tickets().reduce((sum, ticket) => sum + ticket.totalQuantity, 0);
  }

  get remainingCapacity(): number {
    return Math.max(0, this.event.maxCapacity - this.allocatedSeats);
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form.reset({
      name: '',
      totalQuantity: 1,
      regStartDate: this.toLocalDateTime(this.event.date),
      regEndDate: this.toLocalDateTime(this.event.date),
    });
    this.showForm.set(true);
  }

  edit(ticket: TicketCategory): void {
    this.editingId.set(ticket.id);
    this.form.reset({
      name: ticket.name,
      totalQuantity: ticket.totalQuantity,
      regStartDate: this.toLocalDateTime(ticket.regStartDate),
      regEndDate: this.toLocalDateTime(ticket.regEndDate),
    });
    this.showForm.set(true);
  }

  cancel(): void {
    this.showForm.set(false);
    this.editingId.set(null);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    if (new Date(value.regEndDate) < new Date(value.regStartDate)) {
      this.errorMessage.set('Registration end date must be after the start date.');
      return;
    }

    const payload = {
      name: value.name.trim(),
      totalQuantity: Number(value.totalQuantity),
      regStartDate: new Date(value.regStartDate).toISOString(),
      regEndDate: new Date(value.regEndDate).toISOString(),
    };

    this.isSaving.set(true);
    this.successMessage.set(null);
    this.errorMessage.set(null);
    const editingId = this.editingId();
    const request = editingId
      ? this.eventService.updateTicket(this.event.id, editingId, payload)
      : this.eventService.createTicket(this.event.id, payload);

    request.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.showForm.set(false);
        this.editingId.set(null);
        this.successMessage.set(editingId ? 'Ticket category updated.' : 'Ticket category created.');
        this.loadTickets(false);
      },
      error: (err: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to save ticket category.'));
      },
    });
  }

  delete(ticket: TicketCategory): void {
    if (!confirm(`Delete the "${ticket.name}" ticket category?`)) return;
    this.errorMessage.set(null);
    this.eventService.deleteTicket(this.event.id, ticket.id).subscribe({
      next: () => {
        this.successMessage.set(`“${ticket.name}” was deleted.`);
        this.loadTickets(false);
      },
      error: (err: HttpErrorResponse) => {
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to delete ticket category.'));
      },
    });
  }

  private loadTickets(showLoader = true): void {
    if (showLoader) this.isLoading.set(true);
    this.eventService.getTickets(this.event.id).subscribe({
      next: (tickets) => {
        this.tickets.set(tickets);
        this.isLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to load ticket categories.'));
      },
    });
  }

  private toLocalDateTime(value: string): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
  }
}
