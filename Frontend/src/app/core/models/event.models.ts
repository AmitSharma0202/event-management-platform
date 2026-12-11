export type EventMode = 'Online' | 'Offline';
export type EventStatus = 'Draft' | 'Published' | 'Closed' | 'Cancelled';

export type LandingPageTemplate = 'modern' | 'classic';
export type LandingPageFont = 'Inter' | 'Poppins' | 'Merriweather' | 'Roboto';
export type LandingPageSectionType =
  | 'About'
  | 'Schedule'
  | 'Speakers'
  | 'Sponsors'
  | 'Venue'
  | 'FAQs'
  | 'Contact';

export interface LandingPageSectionItem {
  time?: string;
  topic?: string;
  name?: string;
  role?: string;
  photoUrl?: string;
  logoUrl?: string;
  tier?: string;
  question?: string;
  answer?: string;
  description?: string;
}

export interface LandingPageSection {
  id: string;
  type: LandingPageSectionType;
  title: string;
  visible: boolean;
  content?: string;
  address?: string;
  mapNote?: string;
  email?: string;
  phone?: string;
  items: LandingPageSectionItem[];
}

export interface LandingPageConfig {
  template: LandingPageTemplate;
  primaryColor: string;
  backgroundColor: string;
  fontFamily: LandingPageFont;
  heroTitle: string;
  heroSubtitle: string;
  heroBannerUrl?: string | null;
  highlights: string[];
  sections: LandingPageSection[];
}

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

export type FormFieldType =
  | 'text'
  | 'textarea'
  | 'email'
  | 'phone'
  | 'number'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date';

export interface FormFieldConfig {
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  placeholder?: string | null;
  options: string[];
  minLength?: number | null;
  maxLength?: number | null;
  min?: number | null;
  max?: number | null;
}

export interface TicketCategory {
  id: number;
  eventId: number;
  name: string;
  totalQuantity: number;
  registeredCount: number;
  remainingSeats: number;
  regStartDate: string;
  regEndDate: string;
}

export interface TicketCategoryUpsert {
  name: string;
  totalQuantity: number;
  regStartDate: string;
  regEndDate: string;
}

export interface PublicTicketCategory {
  id: number;
  name: string;
  totalQuantity: number;
  registeredCount: number;
  remainingSeats: number;
  regStartDate: string;
  regEndDate: string;
  isAvailable: boolean;
}

export interface PublicEventOrganization {
  name: string;
  logoUrl?: string | null;
}

export interface PublicEvent {
  id: number;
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
  maxCapacity: number;
  totalRegistrations: number;
  remainingSeats?: number | null;
  landingPageJson?: string | null;
  formFieldsJson?: string | null;
  organization: PublicEventOrganization;
  ticketCategories: PublicTicketCategory[];
}

export interface PublicRegistrationRequest {
  ticketCategoryId: number;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string;
  responses: Record<string, unknown>;
}

export interface PublicRegistrationResponse {
  registrationCode: string;
  eventTitle: string;
  ticketCategoryName: string;
  attendeeName: string;
  attendeeEmail: string;
}

export interface EventRegistration {
  id: number;
  registrationCode: string;
  ticketCategoryId: number;
  ticketCategoryName: string;
  attendeeName: string;
  attendeeEmail: string;
  attendeePhone: string;
  responsesJson: string;
  createdAt: string;
}

export interface EventTicketBreakdown {
  id: number;
  name: string;
  totalQuantity: number;
  registeredCount: number;
  remainingSeats: number;
}

export interface EventRegistrationsResponse {
  totalRegistrations: number;
  maxCapacity: number;
  remainingSeats: number;
  ticketBreakdown: EventTicketBreakdown[];
  registrations: EventRegistration[];
}

export function createSectionByType(
  type: LandingPageSectionType,
  ev?: Pick<EventItem, 'description' | 'venue' | 'contactEmail' | 'contactPhone'>
): LandingPageSection {
  const id = `${type.toLowerCase()}-${Math.random().toString(36).slice(2, 8)}`;

  switch (type) {
    case 'About':
      return {
        id,
        type,
        title: 'About the Event',
        visible: true,
        content: ev?.description || 'Share the story, purpose, and key takeaways of your event.',
        items: [],
      };
    case 'Schedule':
      return {
        id,
        type,
        title: 'Event Schedule',
        visible: true,
        items: [
          {
            time: '09:00 AM',
            topic: 'Registration & Welcome Coffee',
            description: 'Check in, pick up your badge, and network with fellow attendees.',
          },
          {
            time: '10:00 AM',
            topic: 'Opening Keynote',
            description: 'Welcome address and vision for the day ahead.',
          },
        ],
      };
    case 'Speakers':
      return {
        id,
        type,
        title: 'Featured Speakers & Guests',
        visible: true,
        items: [
          {
            name: 'Alex Morgan',
            role: 'Keynote Speaker',
            photoUrl: '',
            description: 'Industry leader sharing insights and practical lessons.',
          },
        ],
      };
    case 'Sponsors':
      return {
        id,
        type,
        title: 'Sponsors & Partners',
        visible: true,
        items: [
          {
            name: 'Partner Organization',
            tier: 'Gold Sponsor',
            logoUrl: '',
          },
        ],
      };
    case 'Venue':
      return {
        id,
        type,
        title: 'Venue Details',
        visible: true,
        address: ev?.venue || 'Venue address or online streaming link',
        mapNote: 'Doors open 30 minutes before the event starts. Parking & transit accessible.',
        items: [],
      };
    case 'FAQs':
      return {
        id,
        type,
        title: 'Frequently Asked Questions',
        visible: true,
        items: [
          {
            question: 'What should I bring to the event?',
            answer: 'Bring your registration confirmation code and a valid photo ID.',
          },
        ],
      };
    case 'Contact':
      return {
        id,
        type,
        title: 'Contact Information',
        visible: true,
        email: ev?.contactEmail || '',
        phone: ev?.contactPhone || '',
        content: 'Reach out to our organizing team for sponsorship or attendee inquiries.',
        items: [],
      };
  }
}

export function createDefaultLandingPageConfig(ev: EventItem): LandingPageConfig {
  return {
    template: 'modern',
    primaryColor: '#4f46e5',
    backgroundColor: '#f8fafc',
    fontFamily: 'Inter',
    heroTitle: ev.title,
    heroSubtitle: ev.description,
    heroBannerUrl: ev.bannerUrl ?? null,
    highlights: [ev.category, ev.mode === 'Online' ? 'Live Online Event' : 'In-Person Experience'],
    sections: [
      createSectionByType('About', ev),
      createSectionByType('Schedule', ev),
      createSectionByType('Venue', ev),
      createSectionByType('Contact', ev),
    ],
  };
}
