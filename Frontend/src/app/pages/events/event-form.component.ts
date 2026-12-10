import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EventItem } from '../../core/models/event.models';
import { AuthService } from '../../core/services/auth.service';
import { EventService } from '../../core/services/event.service';
import { extractApiErrorMessage } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-event-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div [class]="embeddedEvent ? '' : 'mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8'">
      @if (!embeddedEvent) {
        <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <a
              routerLink="/dashboard"
              class="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-indigo-600"
            >
              &larr; Back to Dashboard
            </a>
            <h1 class="mt-2 text-2xl font-bold tracking-tight text-slate-900">
              {{ isEditMode() ? 'Edit Event Details' : 'Create New Event' }}
            </h1>
            @if (loadedEvent(); as ev) {
              <p class="mt-1 text-xs text-slate-500">
                Slug: <span class="font-mono font-medium text-slate-700">{{ ev.slug }}</span>
                &bull; Status:
                <span class="font-semibold text-indigo-700">{{ ev.status }}</span>
              </p>
            } @else {
              <p class="mt-1 text-sm text-slate-600">
                Fill in the event details below. A unique public slug will be generated automatically.
              </p>
            }
          </div>
        </div>
      }

      @if (successMessage()) {
        <div class="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {{ successMessage() }}
        </div>
      }

      @if (errorMessage()) {
        <div class="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {{ errorMessage() }}
        </div>
      }

      @if (isLoadingEvent()) {
        <div class="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white"></div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-6">
          <!-- Section 1: Basic Information -->
          <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 class="mb-4 text-base font-semibold text-slate-900">1. Basic Event Details</h2>

            <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label for="title" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Event Title <span class="text-rose-500">*</span>
                </label>
                <input
                  id="title"
                  type="text"
                  formControlName="title"
                  placeholder="TechFest 2026"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                @if (form.controls.title.touched && form.controls.title.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Event title is required.</p>
                }
              </div>

              <div>
                <label for="category" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Category <span class="text-rose-500">*</span>
                </label>
                <select
                  id="category"
                  formControlName="category"
                  class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">Select category...</option>
                  <option value="Conference">Conference</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Hackathon">Hackathon</option>
                  <option value="Webinar">Webinar</option>
                  <option value="Meetup">Meetup</option>
                  <option value="Festival">Festival</option>
                  <option value="Other">Other</option>
                </select>
                @if (form.controls.category.touched && form.controls.category.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Category is required.</p>
                }
              </div>

              <div>
                <label for="maxCapacity" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Maximum Capacity <span class="text-rose-500">*</span>
                </label>
                <input
                  id="maxCapacity"
                  type="number"
                  min="1"
                  formControlName="maxCapacity"
                  placeholder="250"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                @if (form.controls.maxCapacity.touched && form.controls.maxCapacity.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Capacity must be at least 1.</p>
                }
              </div>

              <div class="sm:col-span-2">
                <label for="description" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Description <span class="text-rose-500">*</span>
                </label>
                <textarea
                  id="description"
                  rows="4"
                  formControlName="description"
                  placeholder="Describe what attendees will experience, key speakers, and agenda highlights..."
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                ></textarea>
                @if (form.controls.description.touched && form.controls.description.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Description is required.</p>
                }
              </div>
            </div>
          </section>

          <!-- Section 2: Schedule & Location -->
          <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 class="mb-4 text-base font-semibold text-slate-900">2. Schedule &amp; Venue</h2>

            <div class="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <label for="date" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Event Date <span class="text-rose-500">*</span>
                </label>
                <input
                  id="date"
                  type="date"
                  formControlName="date"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                @if (form.controls.date.touched && form.controls.date.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Event date is required.</p>
                }
              </div>

              <div>
                <label for="startTime" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Start Time <span class="text-rose-500">*</span>
                </label>
                <input
                  id="startTime"
                  type="time"
                  formControlName="startTime"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                @if (form.controls.startTime.touched && form.controls.startTime.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Start time is required.</p>
                }
              </div>

              <div>
                <label for="endTime" class="mb-1.5 block text-sm font-medium text-slate-700">
                  End Time <span class="text-rose-500">*</span>
                </label>
                <input
                  id="endTime"
                  type="time"
                  formControlName="endTime"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                @if (form.controls.endTime.touched && form.controls.endTime.invalid) {
                  <p class="mt-1 text-xs text-rose-600">End time is required.</p>
                }
              </div>

              <div>
                <label for="mode" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Event Mode <span class="text-rose-500">*</span>
                </label>
                <select
                  id="mode"
                  formControlName="mode"
                  class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="Offline">Offline (In-Person)</option>
                  <option value="Online">Online (Virtual)</option>
                </select>
              </div>

              <div class="sm:col-span-2">
                <label for="venue" class="mb-1.5 block text-sm font-medium text-slate-700">
                  {{ form.controls.mode.value === 'Online' ? 'Meeting / Stream Platform' : 'Venue Address' }}
                  <span class="text-rose-500">*</span>
                </label>
                <input
                  id="venue"
                  type="text"
                  formControlName="venue"
                  [placeholder]="
                    form.controls.mode.value === 'Online'
                      ? 'Zoom / Google Meet / YouTube Live'
                      : 'Convention Center Hall B, 123 Main St'
                  "
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                @if (form.controls.venue.touched && form.controls.venue.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Venue is required.</p>
                }
              </div>
            </div>
          </section>

          <!-- Section 3: Organizer Contact -->
          <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 class="mb-4 text-base font-semibold text-slate-900">3. Organizer Contact</h2>

            <div class="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <label for="organizerName" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Organizer Name <span class="text-rose-500">*</span>
                </label>
                <input
                  id="organizerName"
                  type="text"
                  formControlName="organizerName"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                @if (form.controls.organizerName.touched && form.controls.organizerName.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Organizer name is required.</p>
                }
              </div>

              <div>
                <label for="contactEmail" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Contact Email <span class="text-rose-500">*</span>
                </label>
                <input
                  id="contactEmail"
                  type="email"
                  formControlName="contactEmail"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                @if (form.controls.contactEmail.touched && form.controls.contactEmail.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Valid contact email is required.</p>
                }
              </div>

              <div>
                <label for="contactPhone" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Contact Phone <span class="text-rose-500">*</span>
                </label>
                <input
                  id="contactPhone"
                  type="tel"
                  formControlName="contactPhone"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                @if (form.controls.contactPhone.touched && form.controls.contactPhone.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Contact phone is required.</p>
                }
              </div>
            </div>
          </section>

          <!-- Section 4: Media Uploads -->
          <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 class="mb-4 text-base font-semibold text-slate-900">4. Event Branding &amp; Images</h2>

            <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label class="mb-1.5 block text-sm font-medium text-slate-700">
                  Event Banner (optional)
                </label>
                @if (bannerPreviewUrl()) {
                  <img
                    [src]="bannerPreviewUrl()"
                    alt="Event banner preview"
                    class="mb-3 h-32 w-full rounded-xl border border-slate-200 object-cover"
                  />
                } @else {
                  <div class="mb-3 flex h-32 w-full items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                    No banner selected (16:9 recommended)
                  </div>
                }
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  (change)="onFileSelected($event, 'banner')"
                  class="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                />
              </div>

              <div>
                <label class="mb-1.5 block text-sm font-medium text-slate-700">
                  Event Logo (optional)
                </label>
                @if (logoPreviewUrl()) {
                  <img
                    [src]="logoPreviewUrl()"
                    alt="Event logo preview"
                    class="mb-3 h-32 w-32 rounded-xl border border-slate-200 object-cover"
                  />
                } @else {
                  <div class="mb-3 flex h-32 w-32 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                    No logo selected
                  </div>
                }
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  (change)="onFileSelected($event, 'logo')"
                  class="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                />
              </div>
            </div>
          </section>

          <!-- Submit Actions -->
          <div class="flex items-center justify-end gap-3">
            <a
              routerLink="/dashboard"
              class="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </a>
            <button
              type="submit"
              [disabled]="isSubmitting()"
              class="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              @if (isSubmitting()) {
                <span class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
                <span>{{ isEditMode() ? 'Saving Changes...' : 'Creating Event...' }}</span>
              } @else {
                <span>{{ isEditMode() ? 'Save Changes' : 'Create Event & Continue' }}</span>
              }
            </button>
          </div>
        </form>
      }
    </div>
  `,
})
export class EventFormComponent implements OnInit, OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly eventService = inject(EventService);
  private readonly authService = inject(AuthService);

  @Input() embeddedEvent: EventItem | null = null;
  @Output() eventUpdated = new EventEmitter<EventItem>();

  readonly isEditMode = signal(false);
  readonly isLoadingEvent = signal(false);
  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly loadedEvent = signal<EventItem | null>(null);

  readonly bannerPreviewUrl = signal<string | null>(null);
  readonly logoPreviewUrl = signal<string | null>(null);

  private eventId: number | null = null;
  private bannerFile: File | null = null;
  private logoFile: File | null = null;

  readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(250)]],
    description: ['', [Validators.required]],
    category: ['', [Validators.required, Validators.maxLength(100)]],
    date: ['', [Validators.required]],
    startTime: ['09:00', [Validators.required, Validators.maxLength(20)]],
    endTime: ['17:00', [Validators.required, Validators.maxLength(20)]],
    mode: ['Offline', [Validators.required]],
    venue: ['', [Validators.required, Validators.maxLength(500)]],
    organizerName: ['', [Validators.required, Validators.maxLength(200)]],
    contactEmail: ['', [Validators.required, Validators.email, Validators.maxLength(256)]],
    contactPhone: ['', [Validators.required, Validators.maxLength(30)]],
    maxCapacity: [100, [Validators.required, Validators.min(1)]],
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['embeddedEvent'] && this.embeddedEvent) {
      this.isEditMode.set(true);
      this.eventId = this.embeddedEvent.id;
      this.applyEventToForm(this.embeddedEvent);
    }
  }

  ngOnInit(): void {
    if (this.embeddedEvent) {
      this.isEditMode.set(true);
      this.eventId = this.embeddedEvent.id;
      this.applyEventToForm(this.embeddedEvent);
      return;
    }

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      const parsedId = Number(idParam);
      if (!Number.isInteger(parsedId) || parsedId <= 0) {
        this.errorMessage.set('Invalid event ID.');
        return;
      }

      this.isEditMode.set(true);
      this.eventId = parsedId;

      if (this.route.snapshot.queryParamMap.get('created') === 'true') {
        this.successMessage.set('Event created successfully! You can continue refining details below.');
      }

      this.loadEvent(parsedId);
    } else {
      const org = this.authService.organization();
      if (org) {
        this.form.patchValue({
          organizerName: org.name,
          contactEmail: org.email,
          contactPhone: org.phone,
        });
      }
    }
  }

  onFileSelected(event: Event, type: 'banner' | 'logo'): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    if (type === 'banner') {
      this.bannerFile = file;
    } else {
      this.logoFile = file;
    }

    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      if (type === 'banner') {
        this.bannerPreviewUrl.set(dataUrl);
      } else {
        this.logoPreviewUrl.set(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const raw = this.form.getRawValue();
    const formData = new FormData();
    formData.append('Title', raw.title);
    formData.append('Description', raw.description);
    formData.append('Category', raw.category);
    formData.append('Date', raw.date);
    formData.append('StartTime', raw.startTime);
    formData.append('EndTime', raw.endTime);
    formData.append('Mode', raw.mode);
    formData.append('Venue', raw.venue);
    formData.append('OrganizerName', raw.organizerName);
    formData.append('ContactEmail', raw.contactEmail);
    formData.append('ContactPhone', raw.contactPhone);
    formData.append('MaxCapacity', String(raw.maxCapacity));

    if (this.bannerFile) {
      formData.append('Banner', this.bannerFile);
    }
    if (this.logoFile) {
      formData.append('Logo', this.logoFile);
    }

    if (this.isEditMode() && this.eventId !== null) {
      this.eventService.updateEvent(this.eventId, formData).subscribe({
        next: (updated) => {
          this.isSubmitting.set(false);
          this.loadedEvent.set(updated);
          this.bannerPreviewUrl.set(this.authService.resolveMediaUrl(updated.bannerUrl));
          this.logoPreviewUrl.set(this.authService.resolveMediaUrl(updated.logoUrl));
          this.bannerFile = null;
          this.logoFile = null;
          this.successMessage.set('Event details updated successfully.');
          this.eventUpdated.emit(updated);
        },
        error: (err: HttpErrorResponse) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(extractApiErrorMessage(err, 'Failed to update event.'));
        },
      });
    } else {
      this.eventService.createEvent(formData).subscribe({
        next: (created) => {
          this.isSubmitting.set(false);
          this.router.navigate(['/events', created.id, 'edit'], {
            queryParams: { created: 'true' },
          });
        },
        error: (err: HttpErrorResponse) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(extractApiErrorMessage(err, 'Failed to create event.'));
        },
      });
    }
  }

  private loadEvent(id: number): void {
    this.isLoadingEvent.set(true);
    this.eventService.getEventById(id).subscribe({
      next: (ev) => {
        this.isLoadingEvent.set(false);
        this.applyEventToForm(ev);
      },
      error: (err: HttpErrorResponse) => {
        this.isLoadingEvent.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Unable to load event details.'));
      },
    });
  }

  private applyEventToForm(ev: EventItem): void {
    this.loadedEvent.set(ev);
    this.form.patchValue({
      title: ev.title,
      description: ev.description,
      category: ev.category,
      date: ev.date ? ev.date.substring(0, 10) : '',
      startTime: ev.startTime,
      endTime: ev.endTime,
      mode: ev.mode,
      venue: ev.venue,
      organizerName: ev.organizerName,
      contactEmail: ev.contactEmail,
      contactPhone: ev.contactPhone,
      maxCapacity: ev.maxCapacity,
    });
    this.bannerPreviewUrl.set(this.authService.resolveMediaUrl(ev.bannerUrl));
    this.logoPreviewUrl.set(this.authService.resolveMediaUrl(ev.logoUrl));
  }
}
