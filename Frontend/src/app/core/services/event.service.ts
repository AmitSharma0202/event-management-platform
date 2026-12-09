import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EventItem } from '../models/event.models';

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/events`;

  getEvents(): Observable<EventItem[]> {
    return this.http.get<EventItem[]>(this.apiUrl);
  }

  getEventById(id: number): Observable<EventItem> {
    return this.http.get<EventItem>(`${this.apiUrl}/${id}`);
  }

  createEvent(formData: FormData): Observable<EventItem> {
    return this.http.post<EventItem>(this.apiUrl, formData);
  }

  updateEvent(id: number, formData: FormData): Observable<EventItem> {
    return this.http.put<EventItem>(`${this.apiUrl}/${id}`, formData);
  }
}
