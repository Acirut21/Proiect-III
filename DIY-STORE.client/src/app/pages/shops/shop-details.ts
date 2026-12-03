import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { isNotFound } from '../../core/form-helpers';
import { extractErrors } from '../../core/http-errors';
import { ShopsApi } from '../../core/shops-api';
import { Shop } from '../../core/shops.models';

@Component({
  selector: 'app-shop-details',
  imports: [RouterLink],
  templateUrl: './shop-details.html',
})
export class ShopDetails {
  private readonly api = inject(ShopsApi);
  private readonly route = inject(ActivatedRoute);

  protected readonly shop = signal<Shop | null>(null);
  protected readonly notFound = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.api.bySlug(slug).subscribe({
      next: shop => this.shop.set(shop),
      error: (err: unknown) => {
        if (isNotFound(err)) this.notFound.set(true);
        else this.error.set(extractErrors(err)[0]);
      },
    });
  }
}
