import { DatePipe } from '@angular/common';
import { Component, Input, computed, inject } from '@angular/core';
import { EventItem, LandingPageConfig, LandingPageSection } from '../../../core/models/event.models';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-landing-page-preview',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './landing-page-preview.component.html',
  styleUrl: './landing-page-preview.component.css',
})
export class LandingPagePreviewComponent {
  private readonly authService = inject(AuthService);

  @Input({ required: true }) event!: EventItem;
  @Input({ required: true }) config!: LandingPageConfig;

  readonly visibleSections = computed(() =>
    (this.config?.sections ?? []).filter((section) => section.visible)
  );

  get fontStack(): string {
    switch (this.config?.fontFamily) {
      case 'Poppins':
        return "'Poppins', sans-serif";
      case 'Merriweather':
        return "'Merriweather', Georgia, serif";
      case 'Roboto':
        return "'Roboto', sans-serif";
      default:
        return "'Inter', sans-serif";
    }
  }

  get effectiveBannerUrl(): string | null {
    return this.resolveUrl(this.config?.heroBannerUrl || this.event?.bannerUrl);
  }

  get effectiveLogoUrl(): string | null {
    return this.resolveUrl(this.event?.logoUrl);
  }

  resolveUrl(url?: string | null): string | null {
    return this.authService.resolveMediaUrl(url);
  }

  getInitials(name?: string): string {
    const clean = (name || 'S').trim();
    return clean
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }

  trackSection(_index: number, section: LandingPageSection): string {
    return section.id;
  }
}
