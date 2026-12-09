import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardData, EventItem } from '../../core/models/event.models';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { extractApiErrorMessage } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <!-- Page Header -->
      <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl font-bold tracking-tight text-slate-900">
            Organization Dashboard
          </h1>
          <p class="mt-1 text-sm text-slate-600">
            Welcome back{{ orgName() ? ', ' + orgName() : '' }}. Here is an overview of your events and registrations.
          </p>
        </div>

        <a
          routerLink="/events/new"
          class="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          <span>+ Create New Event</span>
        </a>
      </div>

      @if (errorMessage()) {
        <div class="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {{ errorMessage() }}
        </div>
      }

      @if (isLoading()) {
        <div class="grid grid-cols-1 gap-5 sm:grid-cols-3">
          @for (item of [1, 2, 3]; track item) {
            <div class="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"></div>
          }
        </div>
      } @else if (dashboard(); as data) {
        <!-- KPI Cards -->
        <div class="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div class="flex items-center justify-between">
              <p class="text-sm font-medium text-slate-500">Total Events</p>
              <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                </svg>
              </span>
            </div>
            <p class="mt-3 text-3xl font-bold text-slate-900">{{ data.totalEvents }}</p>
            <p class="mt-1 text-xs text-slate-500">All drafts, published, and closed events</p>
          </div>

          <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div class="flex items-center justify-between">
              <p class="text-sm font-medium text-slate-500">Active Events</p>
              <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </span>
            </div>
            <p class="mt-3 text-3xl font-bold text-slate-900">{{ data.activeEvents }}</p>
            <p class="mt-1 text-xs text-slate-500">Currently published &amp; live</p>
          </div>

          <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div class="flex items-center justify-between">
              <p class="text-sm font-medium text-slate-500">Total Registrations</p>
              <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                </svg>
              </span>
            </div>
            <p class="mt-3 text-3xl font-bold text-slate-900">{{ data.totalRegistrations }}</p>
            <p class="mt-1 text-xs text-slate-500">Attendees across all your events</p>
          </div>
        </div>

        <!-- Upcoming & Past Events Section -->
        <section class="mb-8 rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div class="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 class="text-lg font-semibold text-slate-900">Your Events</h2>

            <div class="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                (click)="activeTab.set('upcoming')"
                [class]="
                  activeTab() === 'upcoming'
                    ? 'rounded-lg bg-white px-4 py-1.5 text-sm font-medium text-slate-900 shadow-xs'
                    : 'rounded-lg px-4 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900'
                "
              >
                Upcoming ({{ data.upcomingEvents.length }})
              </button>
              <button
                type="button"
                (click)="activeTab.set('past')"
                [class]="
                  activeTab() === 'past'
                    ? 'rounded-lg bg-white px-4 py-1.5 text-sm font-medium text-slate-900 shadow-xs'
                    : 'rounded-lg px-4 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900'
                "
              >
                Past ({{ data.pastEvents.length }})
              </button>
            </div>
          </div>

          <div class="divide-y divide-slate-100">
            @for (ev of displayedEvents(); track ev.id) {
              <div class="flex flex-col gap-4 p-6 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between">
                <div class="flex items-start gap-4">
                  @if (resolveImage(ev.bannerUrl || ev.logoUrl); as imgUrl) {
                    <img
                      [src]="imgUrl"
                      [alt]="ev.title"
                      class="h-16 w-24 shrink-0 rounded-xl border border-slate-200 object-cover"
                    />
                  } @else {
                    <div class="flex h-16 w-24 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50 to-slate-100 text-xs font-semibold text-indigo-500">
                      {{ ev.category }}
                    </div>
                  }

                  <div>
                    <div class="flex flex-wrap items-center gap-2">
                      <h3 class="text-base font-semibold text-slate-900">{{ ev.title }}</h3>
                      <span [class]="statusBadgeClass(ev.status)">{{ ev.status }}</span>
                      <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        {{ ev.mode }}
                      </span>
                    </div>

                    <div class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>{{ ev.date | date: 'mediumDate' }} • {{ ev.startTime }} - {{ ev.endTime }}</span>
                      <span>{{ ev.venue }}</span>
                      <span>{{ ev.registrationCount }} / {{ ev.maxCapacity }} registered</span>
                    </div>
                  </div>
                </div>

                <div class="flex items-center gap-2 sm:shrink-0">
                  <a
                    [routerLink]="['/events', ev.id, 'edit']"
                    class="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    Manage / Edit
                  </a>
                </div>
              </div>
            } @empty {
              <div class="px-6 py-12 text-center">
                <p class="text-sm font-medium text-slate-700">
                  No {{ activeTab() }} events found.
                </p>
                <p class="mt-1 text-xs text-slate-500">
                  @if (activeTab() === 'upcoming') {
                    Get started by creating your first event.
                  } @else {
                    Completed events will appear here after their scheduled date.
                  }
                </p>
                @if (activeTab() === 'upcoming') {
                  <a
                    routerLink="/events/new"
                    class="mt-4 inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    + Create New Event
                  </a>
                }
              </div>
            }
          </div>
        </section>

        <!-- Recent Registrations Table -->
        <section class="rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div class="border-b border-slate-200 px-6 py-4">
            <h2 class="text-lg font-semibold text-slate-900">Recent Registrations</h2>
            <p class="text-xs text-slate-500">Latest 5 attendee registrations across your events</p>
          </div>

          <div class="overflow-x-auto">
            <table class="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th class="px-6 py-3">Code</th>
                  <th class="px-6 py-3">Attendee</th>
                  <th class="px-6 py-3">Event</th>
                  <th class="px-6 py-3">Ticket Tier</th>
                  <th class="px-6 py-3">Registered On</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 bg-white">
                @for (reg of data.recentRegistrations; track reg.id) {
                  <tr class="hover:bg-slate-50/60">
                    <td class="whitespace-nowrap px-6 py-3.5 font-mono text-xs font-medium text-indigo-700">
                      {{ reg.registrationCode }}
                    </td>
                    <td class="px-6 py-3.5">
                      <p class="font-medium text-slate-900">{{ reg.attendeeName }}</p>
                      <p class="text-xs text-slate-500">{{ reg.attendeeEmail }}</p>
                    </td>
                    <td class="px-6 py-3.5 font-medium text-slate-700">{{ reg.eventTitle }}</td>
                    <td class="whitespace-nowrap px-6 py-3.5">
                      <span class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {{ reg.ticketCategoryName }}
                      </span>
                    </td>
                    <td class="whitespace-nowrap px-6 py-3.5 text-xs text-slate-500">
                      {{ reg.createdAt | date: 'medium' }}
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="5" class="px-6 py-10 text-center text-sm text-slate-500">
                      No registrations yet. Publish an event to start accepting attendees.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly authService = inject(AuthService);

  readonly isLoading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly dashboard = signal<DashboardData | null>(null);
  readonly activeTab = signal<'upcoming' | 'past'>('upcoming');

  readonly orgName = computed(() => this.authService.organization()?.name ?? '');

  readonly displayedEvents = computed<EventItem[]>(() => {
    const data = this.dashboard();
    if (!data) {
      return [];
    }
    return this.activeTab() === 'upcoming' ? data.upcomingEvents : data.pastEvents;
  });

  ngOnInit(): void {
    this.dashboardService.getDashboard().subscribe({
      next: (data) => {
        this.dashboard.set(data);
        this.isLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to load dashboard data.'));
      },
    });
  }

  resolveImage(url?: string | null): string | null {
    return this.authService.resolveMediaUrl(url);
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
