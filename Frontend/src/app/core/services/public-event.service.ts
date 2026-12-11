import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PublicEvent, PublicRegistrationRequest, PublicRegistrationResponse } from '../models/event.models';

@Injectable({ providedIn: 'root' })
export class PublicEventService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/public/events`;

  getEvent(slug: string): Observable<PublicEvent> {
    return this.http.get<PublicEvent>(`${this.apiUrl}/${encodeURIComponent(slug)}`);
  }

  register(slug: string, request: PublicRegistrationRequest): Observable<PublicRegistrationResponse> {
    return this.http.post<PublicRegistrationResponse>(`${this.apiUrl}/${encodeURIComponent(slug)}/register`, request);
  }
}
