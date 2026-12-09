import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div class="flex items-center gap-8">
          <a routerLink="/dashboard" class="flex items-center gap-2.5">
            <div
              class="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-sm font-bold text-white shadow-sm"
            >
              EF
            </div>
            <span class="text-lg font-semibold tracking-tight text-slate-900">EventFlow</span>
          </a>

          <nav class="hidden items-center gap-1 sm:flex">
            <a
              routerLink="/dashboard"
              routerLinkActive="bg-indigo-50 text-indigo-700"
              class="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Dashboard
            </a>
            <a
              routerLink="/events/new"
              routerLinkActive="bg-indigo-50 text-indigo-700"
              class="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              + Create Event
            </a>
          </nav>
        </div>

        <div class="flex items-center gap-4">
          @if (organization(); as org) {
            <div class="flex items-center gap-2.5">
              @if (logoUrl()) {
                <img
                  [src]="logoUrl()"
                  [alt]="org.name"
                  class="h-8 w-8 rounded-full border border-slate-200 object-cover"
                />
              } @else {
                <div
                  class="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700"
                >
                  {{ initials() }}
                </div>
              }
              <div class="hidden text-right md:block">
                <p class="text-sm font-medium leading-none text-slate-900">{{ org.name }}</p>
                <p class="mt-0.5 text-xs text-slate-500">{{ org.email }}</p>
              </div>
            </div>
          }

          <button
            type="button"
            (click)="onLogout()"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          >
            <svg class="h-4 w-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
            </svg>
            <span>Logout</span>
          </button>
        </div>
      </div>
    </header>
  `,
})
export class NavbarComponent {
  private readonly authService = inject(AuthService);

  readonly organization = this.authService.organization;

  readonly logoUrl = computed(() =>
    this.authService.resolveMediaUrl(this.organization()?.logoUrl)
  );

  readonly initials = computed(() => {
    const name = this.organization()?.name?.trim() || 'O';
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  });

  onLogout(): void {
    this.authService.logout();
  }
}
