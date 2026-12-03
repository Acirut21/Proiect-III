import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { CatalogApi } from '../../core/catalog-api';
import { AuthService } from '../../core/auth.service';
import { ProductDetailPage, Review } from '../../core/catalog.models';
import { isNotFound, messageFor, notBlank } from '../../core/form-helpers';
import { extractErrors } from '../../core/http-errors';
import { AddToCart } from '../../shared/add-to-cart/add-to-cart';
import { FavoriteButton } from '../../shared/favorite-button/favorite-button';
import { ImageCarousel } from '../../shared/image-carousel/image-carousel';
import { ProductCard } from '../../shared/product-card/product-card';

const DELIVERY_LABELS: Record<string, string> = { Courier: 'Courier', StorePickup: 'Store pickup' };

/** Pagina unui produs: galerie, pret, stoc, specificatii, descriere si produse similare. */
@Component({
  selector: 'app-product-details',
  imports: [RouterLink, DecimalPipe, DatePipe, ReactiveFormsModule, ImageCarousel, ProductCard, FavoriteButton, AddToCart],
  templateUrl: './product-details.html',
})
export class ProductDetails {
  private readonly api = inject(CatalogApi);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly auth = inject(AuthService);

  protected readonly stars = [1, 2, 3, 4, 5];
  protected readonly reviews = signal<Review[]>([]);
  protected readonly reviewSuccess = signal<string | null>(null);
  protected readonly reviewErrors = signal<string[]>([]);
  protected readonly reviewBusy = signal(false);

  protected readonly reviewForm = this.fb.group({
    rating: ['', Validators.required],
    title: ['', [notBlank, Validators.minLength(2), Validators.maxLength(150)]],
    comment: ['', [notBlank, Validators.minLength(5), Validators.maxLength(1000)]],
  });

  protected readonly product = signal<ProductDetailPage | null>(null);
  protected readonly notFound = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly loading = signal(true);

  /** Reducerea afisata: doar la produsele "On Sale" care au pret vechi. */
  protected readonly discount = computed(() => {
    const p = this.product();
    if (!p || !p.isOnSale || p.previousPrice === null || p.previousPrice <= 0) return null;
    return Math.round((1 - p.price / p.previousPrice) * 100);
  });

  protected readonly deliveryText = computed(() =>
    (this.product()?.deliveryMethods ?? []).map(m => DELIVERY_LABELS[m] ?? m).join(', '),
  );

  protected readonly quickSpecs = computed(() => (this.product()?.specifications ?? []).slice(0, 4));

  constructor() {
    this.route.paramMap
      .pipe(
        switchMap(params => {
          this.loading.set(true);
          this.notFound.set(false);
          this.error.set(null);
          return this.api.product(params.get('slug') ?? '').pipe(
            map(product => ({ product })),
            catchError((err: unknown) => {
              if (isNotFound(err)) this.notFound.set(true);
              else this.error.set(extractErrors(err)[0]);
              return of({ product: null });
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ product }) => {
        this.product.set(product);
        this.reviews.set(product?.reviews ?? []);
        this.reviewSuccess.set(null);
        this.reviewErrors.set([]);
        this.reviewForm.reset();
        this.loading.set(false);
      });
  }

  protected reviewError(field: 'rating' | 'title' | 'comment'): string | null {
    const messages = {
      rating: { required: 'Rating is required.' },
      title: {
        required: 'Title is required.',
        minlength: 'Title must be between 2 and 150 characters.',
        maxlength: 'Title must be between 2 and 150 characters.',
      },
      comment: {
        required: 'Comment is required.',
        minlength: 'Comment must be between 5 and 1000 characters.',
        maxlength: 'Comment must be between 5 and 1000 characters.',
      },
    };
    return messageFor(this.reviewForm.controls[field], messages[field]);
  }

  protected submitReview(): void {
    const product = this.product();
    if (!product || this.reviewBusy()) return;
    if (this.reviewForm.invalid) {
      this.reviewForm.markAllAsTouched();
      return;
    }

    const value = this.reviewForm.getRawValue();
    this.reviewBusy.set(true);
    this.reviewErrors.set([]);
    this.reviewSuccess.set(null);

    this.api
      .addReview({ productId: product.id, rating: Number(value.rating), title: value.title.trim(), comment: value.comment.trim() })
      .subscribe({
        next: review => {
          this.reviews.update(list => [review, ...list]);
          this.reviewForm.reset();
          this.reviewSuccess.set('✅ Review submitted successfully!');
          this.reviewBusy.set(false);
        },
        error: (err: unknown) => {
          this.reviewErrors.set(extractErrors(err));
          this.reviewBusy.set(false);
        },
      });
  }
}
