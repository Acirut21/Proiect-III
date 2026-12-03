import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { Flash } from '../../core/flash';
import { extractErrors } from '../../core/http-errors';
import { ShopsApi } from '../../core/shops-api';
import { Shop } from '../../core/shops.models';

/** "Our Stores in Romania": lista publica; administratorul vede in plus butoanele de editare. */
@Component({
  selector: 'app-shop-list',
  imports: [RouterLink],
  templateUrl: './shop-list.html',
})
export class ShopList {
  private readonly api = inject(ShopsApi);
  private readonly flash = inject(Flash);
  protected readonly auth = inject(AuthService);

  protected readonly shops = signal<Shop[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(this.flash.consume());

  constructor() {
    this.api.list().subscribe({
      next: shops => this.shops.set(shops),
      error: (err: unknown) => this.error.set(extractErrors(err)[0]),
    });
  }
}
