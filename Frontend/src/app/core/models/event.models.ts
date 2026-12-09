export type EventMode = 'Online' | 'Offline';
export type EventStatus = 'Draft' | 'Published' | 'Closed';

export interface EventItem {
  id: number;
  organizationId: number;
  slug: string;
  title: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: EventMode;
  venue: string;
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
  bannerUrl?: string | null;
  logoUrl?: string | null;
  status: EventStatus;
  maxCapacity: number;
  registrationCount: number;
  landingPageJson?: string | null;
  formFieldsJson?: string | null;
  createdAt: string;
}

export interface RecentRegistration {
  id: number;
  registrationCode: string;
  eventId: number;
  eventTitle: string;
  ticketCategoryName: string;
  attendeeName: string;
  attendeeEmail: string;
  createdAt: string;
}

export interface DashboardData {
  totalEvents: number;
  activeEvents: number;
  totalRegistrations: number;
  upcomingEvents: EventItem[];
  pastEvents: EventItem[];
  recentRegistrations: RecentRegistration[];
}
