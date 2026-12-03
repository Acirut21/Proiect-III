import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Shop } from './shops.models';

/** Magazinele fizice: citire publica + administrare (formularul se trimite ca FormData, are poza). */
@Injectable({ providedIn: 'root' })
export class ShopsApi {
  private readonly http = inject(HttpClient);

  list(): Observable<Shop[]> {
    return this.http.get<Shop[]>('/api/shops');
  }

  bySlug(slug: string): Observable<Shop> {
    return this.http.get<Shop>(`/api/shops/${encodeURIComponent(slug)}`);
  }

  adminGet(id: number): Observable<Shop> {
    return this.http.get<Shop>(`/api/admin/shops/${id}`);
  }

  create(data: FormData): Observable<Shop> {
    return this.http.post<Shop>('/api/admin/shops', data);
  }

  update(id: number, data: FormData): Observable<Shop> {
    return this.http.put<Shop>(`/api/admin/shops/${id}`, data);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/shops/${id}`);
  }
}
