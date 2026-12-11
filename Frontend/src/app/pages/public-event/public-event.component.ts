import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { FormFieldConfig, LandingPageConfig, LandingPageSection, PublicEvent, PublicRegistrationResponse, PublicTicketCategory } from '../../core/models/event.models';
import { AuthService } from '../../core/services/auth.service';
import { PublicEventService } from '../../core/services/public-event.service';
import { extractApiErrorMessage } from '../../core/utils/http-error.util';

function phoneValidator(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  if (!value) return null;
  const digits = value.replace(/\D/g, '');
  return /^[+]?[-0-9()\s]{7,30}$/.test(value) && digits.length >= 7 && digits.length <= 15 ? null : { phone: true };
}

@Component({
  selector: 'app-public-event',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './public-event.component.html',
  styleUrl: './public-event.component.css',
})
export class PublicEventComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly publicEventService = inject(PublicEventService);
  private readonly authService = inject(AuthService);

  readonly isLoading = signal(true);
  readonly isSubmitting = signal(false);
  readonly notFound = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly event = signal<PublicEvent | null>(null);
  readonly confirmation = signal<PublicRegistrationResponse | null>(null);

  form: FormGroup = new FormGroup({
    ticketCategoryId: new FormControl<number | null>(null, Validators.required),
    attendeeName: new FormControl('', Validators.required),
    attendeeEmail: new FormControl('', [Validators.required, Validators.email]),
    attendeePhone: new FormControl('', [Validators.required, phoneValidator]),
    responses: new FormGroup({}),
  });

  fields: FormFieldConfig[] = [];
  landingConfig: LandingPageConfig = {
    template: 'modern', primaryColor: '#4f46e5', backgroundColor: '#f8fafc', fontFamily: 'Inter',
    heroTitle: '', heroSubtitle: '', heroBannerUrl: null, highlights: [], sections: [],
  };
  private slug = '';

  ngOnInit(): void {
    this.slug = this.route.snapshot.paramMap.get('slug')?.trim() ?? '';
    if (!this.slug) {
      this.isLoading.set(false);
      this.notFound.set(true);
      return;
    }

    this.publicEventService.getEvent(this.slug).subscribe({
      next: (ev) => {
        this.event.set(ev);
        this.parseLandingPage(ev);
        this.buildDynamicForm(ev);
        this.isLoading.set(false);
        const firstAvailable = ev.ticketCategories.find((ticket) => ticket.isAvailable);
        if (firstAvailable) this.form.controls['ticketCategoryId'].setValue(firstAvailable.id);
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        if (err.status === 404) this.notFound.set(true);
        else this.errorMessage.set(extractApiErrorMessage(err, 'Failed to load this event.'));
      },
    });
  }

  get formResponses(): FormGroup { return this.form.controls['responses'] as FormGroup; }
  get visibleSections(): LandingPageSection[] { return (this.landingConfig.sections ?? []).filter((section) => section.visible); }
  get fontStack(): string {
    switch (this.landingConfig.fontFamily) {
      case 'Poppins': return "'Poppins', sans-serif";
      case 'Merriweather': return "'Merriweather', Georgia, serif";
      case 'Roboto': return "'Roboto', sans-serif";
      default: return "'Inter', sans-serif";
    }
  }
  get effectiveBannerUrl(): string | null { return this.resolveUrl(this.landingConfig.heroBannerUrl || this.event()?.bannerUrl); }
  get effectiveLogoUrl(): string | null {
    const ev = this.event();
    return this.resolveUrl(ev?.organization?.logoUrl || ev?.logoUrl);
  }
  get totalRemainingCapacity(): number {
    const ev = this.event();
    if (!ev) return 0;
    return ev.remainingSeats != null ? ev.remainingSeats : ev.ticketCategories.reduce((sum, ticket) => sum + ticket.remainingSeats, 0);
  }
  get registrationDisabled(): boolean {
    const ev = this.event();
    return !ev?.ticketCategories.some((ticket) => ticket.isAvailable);
  }

  resolveUrl(url?: string | null): string | null { return this.authService.resolveMediaUrl(url); }
  getInitials(name?: string): string {
    const clean = (name || 'Guest').trim();
    return clean.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('');
  }
  ticketStatus(ticket: PublicTicketCategory): 'available' | 'sold-out' | 'closed' {
    if (ticket.remainingSeats <= 0) return 'sold-out';
    if (!ticket.isAvailable) return 'closed';
    return 'available';
  }
  isTicketSelectable(ticket: PublicTicketCategory): boolean { return ticket.isAvailable && ticket.remainingSeats > 0; }
  selectTicket(ticket: PublicTicketCategory): void {
    if (this.isTicketSelectable(ticket)) this.form.controls['ticketCategoryId'].setValue(ticket.id);
  }
  toggleCheckbox(fieldId: string, option: string, domEvent: Event): void {
    const checked = (domEvent.target as HTMLInputElement).checked;
    const control = this.formResponses.controls[fieldId] as FormControl<string[]>;
    const current = Array.isArray(control.value) ? [...control.value] : [];
    const next = checked ? [...current.filter((item) => item !== option), option] : current.filter((item) => item !== option);
    control.setValue(next);
    control.markAsTouched();
  }
  checkboxSelected(fieldId: string, option: string): boolean {
    const control = this.formResponses.controls[fieldId] as FormControl<string[]> | undefined;
    return !!control?.value?.includes(option);
  }

  submitRegistration(): void {
    if (this.registrationDisabled) {
      this.errorMessage.set('Registration is closed for this event.');
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const ev = this.event();
    if (!ev) return;
    const raw = this.form.getRawValue();
    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.publicEventService.register(ev.slug, {
      ticketCategoryId: Number(raw.ticketCategoryId),
      attendeeName: String(raw.attendeeName ?? '').trim(),
      attendeeEmail: String(raw.attendeeEmail ?? '').trim(),
      attendeePhone: String(raw.attendeePhone ?? '').trim(),
      responses: { ...raw.responses },
    }).subscribe({
      next: (result) => {
        this.isSubmitting.set(false);
        this.confirmation.set(result);
      },
      error: (err: HttpErrorResponse) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Registration could not be completed.'));
      },
    });
  }

  registerAnother(): void {
    this.confirmation.set(null);
    this.errorMessage.set(null);
    const firstAvailable = this.event()?.ticketCategories.find((ticket) => ticket.isAvailable)?.id ?? null;
    this.form.reset({ ticketCategoryId: firstAvailable, attendeeName: '', attendeeEmail: '', attendeePhone: '' });
    Object.keys(this.formResponses.controls).forEach((key) => {
      const control = this.formResponses.controls[key];
      control.reset(Array.isArray(control.value) ? [] : '');
    });
  }

  private parseLandingPage(ev: PublicEvent): void {
    let parsed: LandingPageConfig | null = null;
    if (ev.landingPageJson) {
      try {
        const value = JSON.parse(ev.landingPageJson);
        if (value && typeof value === 'object') parsed = value as LandingPageConfig;
      } catch { parsed = null; }
    }
    this.landingConfig = parsed ?? {
      template: 'modern', primaryColor: '#4f46e5', backgroundColor: '#f8fafc', fontFamily: 'Inter',
      heroTitle: ev.title, heroSubtitle: ev.description, heroBannerUrl: ev.bannerUrl,
      highlights: [ev.category, ev.mode], sections: [],
    };
  }

  private buildDynamicForm(ev: PublicEvent): void {
    this.fields = [];
    const responses = this.formResponses;
    Object.keys(responses.controls).forEach((key) => responses.removeControl(key));
    if (!ev.formFieldsJson) return;

    try {
      const fields = JSON.parse(ev.formFieldsJson);
      if (!Array.isArray(fields)) return;
      this.fields = fields as FormFieldConfig[];
      for (const field of this.fields) {
        const validatorsList: ValidatorFn[] = [];
        if (field.required) validatorsList.push(Validators.required);
        if (field.type === 'email') validatorsList.push(Validators.email);
        if (field.type === 'phone') validatorsList.push(phoneValidator);
        if (field.type === 'number') {
          if (field.min != null) validatorsList.push(Validators.min(field.min));
          if (field.max != null) validatorsList.push(Validators.max(field.max));
        }
        if (field.type !== 'checkbox') {
          if (field.minLength != null) validatorsList.push(Validators.minLength(field.minLength));
          if (field.maxLength != null) validatorsList.push(Validators.maxLength(field.maxLength));
        }
        const initialValue: string | string[] = field.type === 'checkbox' ? [] : '';
        responses.addControl(field.id, new FormControl(initialValue, validatorsList));
      }
    } catch {
      this.fields = [];
    }
  }
}
