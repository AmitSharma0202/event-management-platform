import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  EventItem,
  LandingPageConfig,
  LandingPageFont,
  LandingPageSection,
  LandingPageSectionType,
  createDefaultLandingPageConfig,
  createSectionByType,
} from '../../../core/models/event.models';
import { AuthService } from '../../../core/services/auth.service';
import { EventService } from '../../../core/services/event.service';
import { extractApiErrorMessage } from '../../../core/utils/http-error.util';
import { LandingPagePreviewComponent } from '../../../shared/components/landing-page-preview/landing-page-preview.component';

@Component({
  selector: 'app-landing-page-builder',
  standalone: true,
  imports: [FormsModule, LandingPagePreviewComponent],
  templateUrl: './landing-page-builder.component.html',
  styleUrl: './landing-page-builder.component.css',
})
export class LandingPageBuilderComponent implements OnChanges {
  private readonly eventService = inject(EventService);
  private readonly authService = inject(AuthService);

  @Input({ required: true }) event!: EventItem;
  @Output() eventUpdated = new EventEmitter<EventItem>();

  config: LandingPageConfig = createDefaultLandingPageConfig({
    id: 0,
    organizationId: 0,
    slug: '',
    title: '',
    description: '',
    category: 'Conference',
    date: '',
    startTime: '',
    endTime: '',
    mode: 'Offline',
    venue: '',
    organizerName: '',
    contactEmail: '',
    contactPhone: '',
    status: 'Draft',
    maxCapacity: 100,
    registrationCount: 0,
    createdAt: '',
  });

  readonly isSaving = signal(false);
  readonly isUploadingHero = signal(false);
  readonly uploadingItemKey = signal<string | null>(null);
  readonly isPreviewOpen = signal(false);
  readonly previewDevice = signal<'desktop' | 'mobile'>('desktop');
  readonly successMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly fontOptions: LandingPageFont[] = ['Inter', 'Poppins', 'Merriweather', 'Roboto'];
  readonly availableSectionTypes: { type: LandingPageSectionType; label: string }[] = [
    { type: 'About', label: 'About the Event' },
    { type: 'Schedule', label: 'Event Schedule' },
    { type: 'Speakers', label: 'Speakers / Guests' },
    { type: 'Sponsors', label: 'Sponsors' },
    { type: 'Venue', label: 'Venue Details' },
    { type: 'FAQs', label: 'FAQs' },
    { type: 'Contact', label: 'Contact Information' },
  ];

  newHighlightText = '';
  selectedSectionTypeToAdd: LandingPageSectionType = 'About';
  private initializedForEventId: number | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['event'] && this.event && this.initializedForEventId !== this.event.id) {
      this.initializedForEventId = this.event.id;
      this.config = this.parseOrDefaultConfig(this.event);
    }
  }

  resolveImageUrl(url?: string | null): string | null {
    return this.authService.resolveMediaUrl(url);
  }

  selectTemplate(template: 'modern' | 'classic'): void {
    this.config.template = template;
  }

  addHighlight(): void {
    const trimmed = this.newHighlightText.trim();
    if (!trimmed) {
      return;
    }
    this.config.highlights.push(trimmed);
    this.newHighlightText = '';
  }

  removeHighlight(index: number): void {
    this.config.highlights.splice(index, 1);
  }

  onHeroBannerSelected(domEvent: Event): void {
    const input = domEvent.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    this.isUploadingHero.set(true);
    this.errorMessage.set(null);

    this.eventService.uploadEventImage(this.event.id, file).subscribe({
      next: (res) => {
        this.isUploadingHero.set(false);
        this.config.heroBannerUrl = res.url;
        input.value = '';
      },
      error: (err: HttpErrorResponse) => {
        this.isUploadingHero.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to upload banner image.'));
        input.value = '';
      },
    });
  }

  clearHeroBanner(): void {
    this.config.heroBannerUrl = null;
  }

  addSection(type?: LandingPageSectionType): void {
    const targetType = type ?? this.selectedSectionTypeToAdd;
    this.config.sections.push(createSectionByType(targetType, this.event));
  }

  removeSection(index: number): void {
    this.config.sections.splice(index, 1);
  }

  moveSectionUp(index: number): void {
    if (index <= 0) {
      return;
    }
    const sections = this.config.sections;
    [sections[index - 1], sections[index]] = [sections[index], sections[index - 1]];
  }

  moveSectionDown(index: number): void {
    const sections = this.config.sections;
    if (index >= sections.length - 1) {
      return;
    }
    [sections[index], sections[index + 1]] = [sections[index + 1], sections[index]];
  }

  addSectionItem(section: LandingPageSection): void {
    switch (section.type) {
      case 'Schedule':
        section.items.push({ time: '', topic: '', description: '' });
        break;
      case 'Speakers':
        section.items.push({ name: '', role: '', photoUrl: '', description: '' });
        break;
      case 'Sponsors':
        section.items.push({ name: '', tier: '', logoUrl: '' });
        break;
      case 'FAQs':
        section.items.push({ question: '', answer: '' });
        break;
    }
  }

  removeSectionItem(section: LandingPageSection, itemIndex: number): void {
    section.items.splice(itemIndex, 1);
  }

  onItemImageSelected(
    domEvent: Event,
    section: LandingPageSection,
    itemIndex: number,
    field: 'photoUrl' | 'logoUrl'
  ): void {
    const input = domEvent.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    const key = `${section.id}-${itemIndex}-${field}`;
    this.uploadingItemKey.set(key);
    this.errorMessage.set(null);

    this.eventService.uploadEventImage(this.event.id, file).subscribe({
      next: (res) => {
        this.uploadingItemKey.set(null);
        section.items[itemIndex][field] = res.url;
        input.value = '';
      },
      error: (err: HttpErrorResponse) => {
        this.uploadingItemKey.set(null);
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to upload image.'));
        input.value = '';
      },
    });
  }

  openPreview(): void {
    this.isPreviewOpen.set(true);
  }

  closePreview(): void {
    this.isPreviewOpen.set(false);
  }

  saveChanges(): void {
    if (!this.config.heroTitle.trim()) {
      this.errorMessage.set('Hero Title is required before saving.');
      return;
    }

    this.isSaving.set(true);
    this.successMessage.set(null);
    this.errorMessage.set(null);

    this.eventService.saveLandingPage(this.event.id, this.config).subscribe({
      next: (updatedEvent) => {
        this.isSaving.set(false);
        this.successMessage.set('Landing page saved successfully!');
        this.eventUpdated.emit(updatedEvent);
      },
      error: (err: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.errorMessage.set(extractApiErrorMessage(err, 'Failed to save landing page.'));
      },
    });
  }

  private parseOrDefaultConfig(ev: EventItem): LandingPageConfig {
    if (!ev.landingPageJson) {
      return createDefaultLandingPageConfig(ev);
    }

    try {
      const parsed = JSON.parse(ev.landingPageJson) as Partial<LandingPageConfig>;
      const fallback = createDefaultLandingPageConfig(ev);

      return {
        template: parsed.template === 'classic' ? 'classic' : 'modern',
        primaryColor: parsed.primaryColor || fallback.primaryColor,
        backgroundColor: parsed.backgroundColor || fallback.backgroundColor,
        fontFamily: this.fontOptions.includes(parsed.fontFamily as LandingPageFont)
          ? (parsed.fontFamily as LandingPageFont)
          : 'Inter',
        heroTitle: parsed.heroTitle ?? fallback.heroTitle,
        heroSubtitle: parsed.heroSubtitle ?? fallback.heroSubtitle,
        heroBannerUrl: parsed.heroBannerUrl ?? fallback.heroBannerUrl,
        highlights: Array.isArray(parsed.highlights) ? parsed.highlights : fallback.highlights,
        sections: Array.isArray(parsed.sections)
          ? parsed.sections.map((s) => ({
              ...s,
              items: Array.isArray(s.items) ? s.items : [],
            }))
          : fallback.sections,
      };
    } catch {
      return createDefaultLandingPageConfig(ev);
    }
  }
}
