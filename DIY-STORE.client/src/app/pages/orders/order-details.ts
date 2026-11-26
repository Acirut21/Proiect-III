import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Flash } from '../../core/flash';
import { isNotFound } from '../../core/form-helpers';
import { extractErrors } from '../../core/http-errors';
import { OrdersApi } from '../../core/orders-api';
import { Order } from '../../core/orders.models';

/** Detaliile unei comenzi; dupa plasare afiseaza si mesajul de confirmare. */
@Component({
  selector: 'app-order-details',
  imports: [RouterLink, DecimalPipe, DatePipe],
  templateUrl: './order-details.html',
})
export class OrderDetails {
  private readonly api = inject(OrdersApi);
  private readonly route = inject(ActivatedRoute);
  private readonly flash = inject(Flash);

  protected readonly success = signal<string | null>(this.flash.consume());
  protected readonly order = signal<Order | null>(null);
  protected readonly notFound = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly payment = computed(() => {
    const o = this.order();
    if (!o) return '';
    return o.paymentMethod === 'Card'
      ? `Card (${o.cardBrand ?? 'Card'} •••• ${o.cardLast4 ?? ''})`
      : 'Pay on delivery / at pickup';
  });

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.api.get(id).subscribe({
      next: order => this.order.set(order),
      error: (err: unknown) => {
        if (isNotFound(err)) this.notFound.set(true);
        else this.error.set(extractErrors(err)[0]);
      },
    });
  }
}
