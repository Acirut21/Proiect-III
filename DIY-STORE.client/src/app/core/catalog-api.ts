import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  FilterOptions,
  Facets,
  Review,
  ReviewContent,
  ReviewRequest,
  HomeData,
  ProductDetailPage,
  ProductPage,
  ProductQuery,
  PublicCategory,
} from './catalog.models';

/** Apelurile catre API-ul public de rasfoire (fara autentificare). */
@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient);

  categories(): Observable<PublicCategory[]> {
    return this.http.get<PublicCategory[]>('/api/catalog/categories');
  }

  category(slug: string): Observable<PublicCategory> {
    return this.http.get<PublicCategory>(`/api/catalog/categories/${encodeURIComponent(slug)}`);
  }

  home(): Observable<HomeData> {
    return this.http.get<HomeData>('/api/catalog/home');
  }

  products(query: ProductQuery): Observable<ProductPage> {
    return this.http.get<ProductPage>('/api/catalog/products', { params: toParams(query) });
  }

  promotions(query: ProductQuery): Observable<ProductPage> {
    return this.http.get<ProductPage>('/api/catalog/promotions', { params: toParams(query) });
  }

  addReview(request: ReviewRequest): Observable<Review> {
    return this.http.post<Review>('/api/reviews', request);
  }

  facets(scope: { cat?: string; sub?: string; promotions?: boolean }): Observable<Facets> {
    return this.http.get<Facets>('/api/catalog/facets', {
      params: toParams({ cat: scope.cat, sub: scope.sub, promotions: scope.promotions ? 'true' : undefined } as ProductQuery),
    });
  }

  updateReview(id: number, content: ReviewContent): Observable<Review> {
    return this.http.put<Review>(`/api/reviews/${id}`, content);
  }

  deleteReview(id: number): Observable<void> {
    return this.http.delete<void>(`/api/reviews/${id}`);
  }

  filterOptions(): Observable<FilterOptions> {
    return this.http.get<FilterOptions>('/api/catalog/filter-options');
  }

  search(q: string): Observable<ProductPage> {
    return this.http.get<ProductPage>('/api/catalog/search', { params: toParams({ q } as ProductQuery) });
  }

  product(slug: string): Observable<ProductDetailPage> {
    return this.http.get<ProductDetailPage>(`/api/catalog/products/${encodeURIComponent(slug)}`);
  }
}

function toParams(query: ProductQuery): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      for (const item of value) params = params.append(key, item);
    } else if (value !== undefined && value !== '') {
      params = params.set(key, value);
    }
  }
  return params;
}
