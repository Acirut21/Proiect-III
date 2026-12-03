import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ContactMessageRequest, MessageDetail, MessageSummary } from './support.models';

/** Formularul public de suport + mesajele vazute de administrator. */
@Injectable({ providedIn: 'root' })
export class SupportApi {
  private readonly http = inject(HttpClient);

  send(request: ContactMessageRequest): Observable<{ name: string }> {
    return this.http.post<{ name: string }>('/api/support/messages', request);
  }

  messages(): Observable<MessageSummary[]> {
    return this.http.get<MessageSummary[]>('/api/admin/messages');
  }

  message(id: number): Observable<MessageDetail> {
    return this.http.get<MessageDetail>(`/api/admin/messages/${id}`);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/messages/${id}`);
  }
}
