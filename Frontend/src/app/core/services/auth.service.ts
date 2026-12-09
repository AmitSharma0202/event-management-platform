import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest, OrganizationProfile } from '../models/auth.models';

const TOKEN_STORAGE_KEY = 'event_platform_token';
const ORG_STORAGE_KEY = 'event_platform_org';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  private readonly _token = signal<string | null>(this.readStoredToken());
  private readonly _organization = signal<OrganizationProfile | null>(this.readStoredOrg());

  readonly token = this._token.asReadonly();
  readonly organization = this._organization.asReadonly();
  readonly isAuthenticated = computed(() => {
    const t = this._token();
    return !!t && !this.isJwtExpired(t);
  });

  login(payload: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/login`, payload)
      .pipe(tap((res) => this.persistSession(res)));
  }

  register(formData: FormData): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.apiUrl}/register`, formData)
      .pipe(tap((res) => this.persistSession(res)));
  }

  fetchMe(): Observable<OrganizationProfile> {
    return this.http.get<OrganizationProfile>(`${this.apiUrl}/me`).pipe(
      tap((org) => {
        this._organization.set(org);
        localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(org));
      })
    );
  }

  logout(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(ORG_STORAGE_KEY);
    this._token.set(null);
    this._organization.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    const t = this._token();
    if (!t || this.isJwtExpired(t)) {
      return null;
    }
    return t;
  }

  resolveMediaUrl(url?: string | null): string | null {
    if (!url) {
      return null;
    }
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
      return url;
    }
    return `${environment.backendBaseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
  }

  private persistSession(res: AuthResponse): void {
    localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
    localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(res.organization));
    this._token.set(res.token);
    this._organization.set(res.organization);
  }

  private readStoredToken(): string | null {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token || this.isJwtExpired(token)) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(ORG_STORAGE_KEY);
      return null;
    }
    return token;
  }

  private readStoredOrg(): OrganizationProfile | null {
    const raw = localStorage.getItem(ORG_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as OrganizationProfile;
    } catch {
      return null;
    }
  }

  private isJwtExpired(token: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return true;
      }
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      const payload = JSON.parse(atob(padded)) as { exp?: number };
      if (!payload.exp) {
        return false;
      }
      return Date.now() >= payload.exp * 1000;
    } catch {
      return true;
    }
  }
}
