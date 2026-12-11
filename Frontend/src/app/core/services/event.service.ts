import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EventItem, LandingPageConfig, FormFieldConfig, TicketCategory, TicketCategoryUpsert, EventRegistrationsResponse } from '../models/event.models';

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

  uploadEventImage(id: number, file: File): Observable<{ url: string }> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{ url: string }>(`${this.apiUrl}/${id}/upload-image`, formData);
  }

  saveLandingPage(id: number, config: LandingPageConfig): Observable<EventItem> {
    return this.http.put<EventItem>(`${this.apiUrl}/${id}/landing-page`, config);
  }

  saveFormFields(id: number, fields: FormFieldConfig[]): Observable<EventItem> {
    return this.http.put<EventItem>(`${this.apiUrl}/${id}/form-fields`, fields);
  }

  getTickets(id: number): Observable<TicketCategory[]> {
    return this.http.get<TicketCategory[]>(`${this.apiUrl}/${id}/tickets`);
  }

  createTicket(id: number, ticket: TicketCategoryUpsert): Observable<TicketCategory> {
    return this.http.post<TicketCategory>(`${this.apiUrl}/${id}/tickets`, ticket);
  }

  updateTicket(id: number, ticketId: number, ticket: TicketCategoryUpsert): Observable<TicketCategory> {
    return this.http.put<TicketCategory>(`${this.apiUrl}/${id}/tickets/${ticketId}`, ticket);
  }

  deleteTicket(id: number, ticketId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/tickets/${ticketId}`);
  }

  updateStatus(id: number, status: string): Observable<{ status: string }> {
    return this.http.patch<{ status: string }>(`${this.apiUrl}/${id}/status`, { status });
  }

  deleteEvent(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  getRegistrations(
    id: number,
    search?: string,
    ticketCategoryId?: number | null,
    date?: string
  ): Observable<EventRegistrationsResponse> {
    let params = new HttpParams();
    if (search?.trim()) params = params.set('search', search.trim());
    if (ticketCategoryId) params = params.set('ticketCategoryId', String(ticketCategoryId));
    if (date) params = params.set('date', date);
    return this.http.get<EventRegistrationsResponse>(`${this.apiUrl}/${id}/registrations`, { params });
  }

  exportRegistrations(
    id: number,
    search?: string,
    ticketCategoryId?: number | null,
    date?: string
  ): Observable<Blob> {
    let params = new HttpParams();
    if (search?.trim()) params = params.set('search', search.trim());
    if (ticketCategoryId) params = params.set('ticketCategoryId', String(ticketCategoryId));
    if (date) params = params.set('date', date);
    return this.http.get(`${this.apiUrl}/${id}/registrations/export`, {
      params,
      responseType: 'blob',
    });
  }
}
