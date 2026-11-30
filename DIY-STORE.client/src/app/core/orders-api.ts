import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CheckoutRequest, Order, OrderSummary } from './orders.models';

/** Comenzile utilizatorului autentificat. */
@Injectable({ providedIn: 'root' })
export class OrdersApi {
  private readonly http = inject(HttpClient);

  list(): Observable<OrderSummary[]> {
    return this.http.get<OrderSummary[]>('/api/orders');
  }

  place(request: CheckoutRequest): Observable<Order> {
    return this.http.post<Order>('/api/orders', request);
  }

  get(id: number): Observable<Order> {
    return this.http.get<Order>(`/api/orders/${id}`);
  }
}
