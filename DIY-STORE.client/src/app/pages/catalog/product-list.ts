import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { catchError, merge, of, switchMap, tap } from 'rxjs';
import { CatalogApi } from '../../core/catalog-api';
import { Facets, ProductPage, ProductQuery, PublicCategory } from '../../core/catalog.models';
import { extractErrors } from '../../core/http-errors';
import { ProductCard } from '../../shared/product-card/product-card';
import { FacetSidebar, valuesOf } from './facet-sidebar';
import { FilterPanel } from './filter-panel';

interface Chip {
  label: string;
  /** Ce se schimba in adresa cand chip-ul este scos. */
  remove: Params;
}

/** Parametrii de filtrare din bara laterala; "Clear all" ii goleste pe toti. */
const FACET_KEYS = ['brand', 'inStock', 'minRating', 'delivery', 'spec', 'minPrice', 'maxPrice'];

/**
 * Lista de produse. Aceeasi pagina serveste "/products" (cu filtre pe categorie, subcategorie, pret,
 * "On Sale only") si "/promotions" (doar produse la reducere, cu filtru pe categorie).
 * Filtrele de magazin (bara laterala), ordonarea si filtrul avansat traiesc in adresa
 * (?cat=...&brand=Bosch&sort=price-asc&page=2), deci paginile se pot distribui prin link.
 */
@Component({
  selector: 'app-product-list',
  imports: [ReactiveFormsModule, RouterLink, ProductCard, FilterPanel, FacetSidebar],
  templateUrl: './product-list.html',
})
export class ProductList {
  private readonly api = inject(CatalogApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly isPromotions = this.route.snapshot.data['promotions'] === true;
  protected readonly pageSizes = [4, 8, 12];
  protected readonly sorts = [
    { value: '', label: 'Default' },
    { value: 'price-asc', label: 'Price: low to high' },
    { value: 'price-desc', label: 'Price: high to low' },
    { value: 'name', label: 'Name: A to Z' },
    { value: 'newest', label: 'Newest first' },
  ];

  protected readonly page = signal<ProductPage | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly categories = signal<PublicCategory[]>([]);
  protected readonly activeFilter = signal('');
  protected readonly suppliers = signal<string[]>([]);
  protected readonly models = signal<string[]>([]);
  protected readonly facets = signal<Facets | null>(null);
  /** Mesajul erorii daca filtrele din bara laterala nu s-au putut incarca. */
  protected readonly facetsError = signal<string | null>(null);
  protected readonly query = signal<Params>({});
  /** Pe ecrane mici bara laterala se deschide cu butonul "Filters". */
  protected readonly sidebarOpen = signal(false);

  protected readonly filters = this.fb.group({
    perPage: ['12'],
    sort: [''],
    onSale: [false],
    cat: [''],
  });

  /** Alegerile din bara laterala, ca etichete care pot fi scoase una cate una. */
  protected readonly chips = computed<Chip[]>(() => {
    const q = this.query();
    const chips: Chip[] = [];

    const minPrice = String(q['minPrice'] ?? '');
    const maxPrice = String(q['maxPrice'] ?? '');
    if (minPrice || maxPrice) {
      const label = minPrice && maxPrice ? `${minPrice} – ${maxPrice} RON` : minPrice ? `from ${minPrice} RON` : `up to ${maxPrice} RON`;
      chips.push({ label: `Price: ${label}`, remove: { minPrice: null, maxPrice: null } });
    }
    for (const value of valuesOf(q, 'brand'))
      chips.push({ label: value, remove: { brand: valuesOf(q, 'brand').filter(v => v !== value) } });
    for (const value of valuesOf(q, 'spec')) {
      const [name, ...rest] = value.split('|');
      chips.push({ label: `${name}: ${rest.join('|')}`, remove: { spec: valuesOf(q, 'spec').filter(v => v !== value) } });
    }
    for (const value of valuesOf(q, 'delivery'))
      chips.push({
        label: value === 'StorePickup' ? 'Store pickup' : 'Courier delivery',
        remove: { delivery: valuesOf(q, 'delivery').filter(v => v !== value) },
      });
    if (q['inStock'] === 'true') chips.push({ label: 'In stock', remove: { inStock: null } });
    if (q['minRating']) chips.push({ label: `${q['minRating']}★ & up`, remove: { minRating: null } });
    return chips;
  });

  private current: Params = {};
  private facetScope = '';

  constructor() {
    this.api.filterOptions().subscribe({
      next: options => {
        this.suppliers.set(options.suppliers);
        this.models.set(options.models);
      },
      error: () => undefined,
    });

    if (this.isPromotions) {
      this.api.categories().subscribe({ next: list => this.categories.set(list), error: () => undefined });
    }

    // Marimea paginii, ordonarea, "On Sale only" si categoria se aplica imediat
    merge(
      this.filters.controls.perPage.valueChanges,
      this.filters.controls.sort.valueChanges,
      this.filters.controls.onSale.valueChanges,
      this.filters.controls.cat.valueChanges,
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.apply());

    this.route.queryParams
      .pipe(
        tap(query => {
          this.current = query;
          this.query.set(query);
          this.activeFilter.set(query['filter'] ?? '');
          this.error.set(null);
          this.page.set(null);
          this.filters.patchValue({
            perPage: query['perPage'] ?? '12',
            sort: query['sort'] ?? '',
            onSale: query['onSale'] === 'true',
            cat: query['cat'] ?? '',
          }, { emitEvent: false });
          this.loadFacets(query);
        }),
        switchMap(query => {
          const request = this.isPromotions ? this.api.promotions(query as ProductQuery) : this.api.products(query as ProductQuery);
          return request.pipe(
            catchError((err: unknown) => {
              this.error.set(extractErrors(err)[0]);
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(result => {
        this.page.set(result);
        // Afisam marimea reala a paginii (serverul accepta doar 4, 8 sau 12)
        if (result) this.filters.patchValue({ perPage: String(result.perPage) }, { emitEvent: false });
      });
  }

  protected get start(): number {
    const p = this.page();
    return p ? (p.page - 1) * p.perPage + 1 : 0;
  }

  protected get end(): number {
    const p = this.page();
    return p ? Math.min(p.page * p.perPage, p.totalCount) : 0;
  }

  protected pages(): number[] {
    return Array.from({ length: this.page()?.totalPages ?? 0 }, (_, i) => i + 1);
  }

  /** Aplica controalele de sus (marime pagina, ordonare, On Sale, categorie) peste ce e deja in adresa. */
  protected apply(): void {
    const value = this.filters.getRawValue();
    this.patch({
      cat: this.isPromotions ? value.cat || null : this.current['cat'] ?? null,
      onSale: !this.isPromotions && value.onSale ? 'true' : null,
      perPage: value.perPage !== '12' ? value.perPage : null,
      sort: value.sort || null,
    });
  }

  /**
   * Schimba parametrii din adresa: o valoare goala (null, '', lista goala) ii scoate, iar pagina revine la 1.
   * Subcategoria nu se schimba cand se alege alta categorie (doar pe Promotions exista un select de categorie).
   */
  protected patch(changes: Params): void {
    const query: Params = { ...this.current };
    delete query['page'];

    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) delete query[key];
      else query[key] = value;
    }

    void this.router.navigate([], { relativeTo: this.route, queryParams: query });
  }

  protected clearFacets(): void {
    this.patch(Object.fromEntries(FACET_KEYS.map(key => [key, null])));
  }

  /** Filtrul avansat se aplica din panou; revine la prima pagina. */
  protected applyFilter(text: string): void {
    this.patch({ filter: text || null });
  }

  /** Filtrele din bara laterala depind doar de categoria si subcategoria curenta, nu si de alegeri. */
  private loadFacets(query: Params): void {
    const scope = `${query['cat'] ?? ''}|${query['sub'] ?? ''}`;
    if (scope === this.facetScope) return;
    this.facetScope = scope;

    this.facetsError.set(null);
    this.api.facets({ cat: query['cat'], sub: query['sub'], promotions: this.isPromotions }).subscribe({
      next: facets => this.facets.set(facets),
      error: (err: unknown) => {
        this.facets.set(null);
        this.facetsError.set(err instanceof HttpErrorResponse && err.status > 0 ? `HTTP ${err.status}` : extractErrors(err)[0]);
        this.facetScope = ''; // la urmatoarea navigare se incearca din nou
      },
    });
  }

  protected retryFacets(): void {
    this.facetScope = '';
    this.loadFacets(this.current);
  }
}
