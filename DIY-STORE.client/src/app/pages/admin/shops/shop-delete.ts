import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Flash } from '../../../core/flash';
import { isNotFound } from '../../../core/form-helpers';
import { extractErrors } from '../../../core/http-errors';
import { ShopsApi } from '../../../core/shops-api';
import { Shop } from '../../../core/shops.models';

@Component({
  selector: 'app-shop-delete',
  imports: [RouterLink],
  templateUrl: './shop-delete.html',
})
export class ShopDelete {
  private readonly api = inject(ShopsApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly flash = inject(Flash);

  private readonly id = Number(this.route.snapshot.paramMap.get('id'));

  protected readonly shop = signal<Shop | null>(null);
  protected readonly notFound = signal(false);
  protected readonly errors = signal<string[]>([]);
  protected readonly busy = signal(false);

  constructor() {
    this.api.adminGet(this.id).subscribe({
      next: shop => this.shop.set(shop),
      error: (err: unknown) => {
        if (isNotFound(err)) this.notFound.set(true);
        else this.errors.set(extractErrors(err));
      },
    });
  }

  protected confirm(): void {
    this.busy.set(true);
    this.errors.set([]);

    this.api.delete(this.id).subscribe({
      next: () => {
        this.flash.set('Shop deleted successfully!');
        void this.router.navigate(['/shops']);
      },
      error: (err: unknown) => {
        this.errors.set(extractErrors(err));
        this.busy.set(false);
      },
    });
  }
}
