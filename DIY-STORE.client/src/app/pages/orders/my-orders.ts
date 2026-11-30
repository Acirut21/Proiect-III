import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { extractErrors } from '../../core/http-errors';
import { OrdersApi } from '../../core/orders-api';
import { OrderSummary } from '../../core/orders.models';

/** Istoricul comenzilor utilizatorului, cele mai recente primele. */
@Component({
  selector: 'app-my-orders',
  imports: [RouterLink, DecimalPipe, DatePipe],
  templateUrl: './my-orders.html',
})
export class MyOrders {
  private readonly api = inject(OrdersApi);

  protected readonly orders = signal<OrderSummary[] | null>(null);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.api.list().subscribe({
      next: orders => this.orders.set(orders),
      error: (err: unknown) => this.error.set(extractErrors(err)[0]),
    });
  }
}
