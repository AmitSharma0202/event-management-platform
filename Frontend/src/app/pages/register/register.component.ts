import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { extractApiErrorMessage } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 px-4 py-12">
      <div class="w-full max-w-xl">
        <div class="mb-8 text-center">
          <div class="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-md shadow-indigo-200">
            EF
          </div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">Register your Organization</h1>
          <p class="mt-1.5 text-sm text-slate-600">
            Launch branded event pages and manage registrations in minutes
          </p>
        </div>

        <div class="rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm">
          @if (errorMessage()) {
            <div class="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {{ errorMessage() }}
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5">
            <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label for="name" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Organization Name <span class="text-rose-500">*</span>
                </label>
                <input
                  id="name"
                  type="text"
                  formControlName="name"
                  placeholder="Acme Tech Community"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                @if (form.controls.name.touched && form.controls.name.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Organization name is required.</p>
                }
              </div>

              <div>
                <label for="email" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Email <span class="text-rose-500">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  formControlName="email"
                  placeholder="hello@acme.org"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                @if (form.controls.email.touched && form.controls.email.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Please enter a valid email address.</p>
                }
              </div>

              <div>
                <label for="phone" class="mb-1.5 block text-sm font-medium text-slate-700">
                  Phone <span class="text-rose-500">*</span>
                </label>
                <input
                  id="phone"
                  type="tel"
                  formControlName="phone"
                  placeholder="+1 (555) 234-5678"
                  class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                @if (form.controls.phone.touched && form.controls.phone.invalid) {
                  <p class="mt-1 text-xs text-rose-600">Phone number is required.</p>
                }
              </div>
            </div>

            <div>
              <label for="password" class="mb-1.5 block text-sm font-medium text-slate-700">
                Password <span class="text-rose-500">*</span>
              </label>
              <input
                id="password"
                type="password"
                formControlName="password"
                placeholder="At least 6 characters"
                class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <p class="mt-1 text-xs text-rose-600">Password must be at least 6 characters.</p>
              }
            </div>

            <div>
              <label for="description" class="mb-1.5 block text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                id="description"
                rows="3"
                formControlName="description"
                placeholder="Tell attendees about your organization and the events you host..."
                class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              ></textarea>
            </div>

            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">
                Organization Logo (optional)
              </label>
              <div class="flex items-center gap-4">
                @if (logoPreviewUrl()) {
                  <img
                    [src]="logoPreviewUrl()"
                    alt="Logo preview"
                    class="h-14 w-14 rounded-xl border border-slate-200 object-cover"
                  />
                } @else {
                  <div class="flex h-14 w-14 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs text-slate-400">
                    Logo
                  </div>
                }
                <div class="flex-1">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    (change)="onLogoSelected($event)"
                    class="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                  <p class="mt-1 text-xs text-slate-500">PNG, JPG, GIF, or WebP up to 5 MB.</p>
                </div>
              </div>
            </div>

            <button
              type="submit"
              [disabled]="isSubmitting()"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              @if (isSubmitting()) {
                <span class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></span>
                <span>Creating organization...</span>
              } @else {
                <span>Create Organization Account</span>
              }
            </button>
          </form>

          <p class="mt-6 text-center text-sm text-slate-600">
            Already registered?
            <a routerLink="/login" class="font-semibold text-indigo-600 hover:text-indigo-700">
              Sign in instead
            </a>
          </p>
        </div>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly logoPreviewUrl = signal<string | null>(null);
  private selectedLogoFile: File | null = null;

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(200)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(256)]],
    phone: ['', [Validators.required, Validators.maxLength(30)]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    description: [''],
  });

  onLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.selectedLogoFile = file;

    if (!file) {
      this.logoPreviewUrl.set(null);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      this.logoPreviewUrl.set(reader.result as string);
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

    const raw = this.form.getRawValue();
    const formData = new FormData();
    formData.append('Name', raw.name);
    formData.append('Email', raw.email);
    formData.append('Phone', raw.phone);
    formData.append('Password', raw.password);
    if (raw.description.trim()) {
      formData.append('Description', raw.description.trim());
    }
    if (this.selectedLogoFile) {
      formData.append('Logo', this.selectedLogoFile);
    }

    this.authService.register(formData).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },
      error: (err: HttpErrorResponse) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(
          extractApiErrorMessage(
            err,
            'Registration failed. Please check your details and try again.'
          )
        );
      },
    });
  }
}
