import { Component, input, linkedSignal, output, signal } from '@angular/core';
import { Params } from '@angular/router';
import { Facets } from '../../core/catalog.models';

const COLLAPSED = 6;

/** Lista de valori (una singura sau mai multe) dintr-un parametru de adresa. */
export function valuesOf(query: Params, key: string): string[] {
  const value = query[key];
  if (value === undefined || value === null || value === '') return [];
  return Array.isArray(value) ? value.map(String) : [String(value)];
}

/**
 * Bara laterala cu filtre de magazin: pret, producator, disponibilitate, livrare, nota si specificatii (putere etc.).
 * Starea traieste in adresa paginii; componenta o citeste (`query`) si anunta schimbarile prin `changed`.
 */
@Component({
  selector: 'app-facet-sidebar',
  templateUrl: './facet-sidebar.html',
})
export class FacetSidebar {
  readonly facets = input<Facets | null>(null);
  readonly query = input<Params>({});
  readonly changed = output<Params>();

  protected readonly min = linkedSignal(() => String(this.query()['minPrice'] ?? ''));
  protected readonly max = linkedSignal(() => String(this.query()['maxPrice'] ?? ''));
  protected readonly expanded = signal<ReadonlySet<string>>(new Set());

  protected readonly collapsed = COLLAPSED;

  protected selected(key: string): string[] {
    return valuesOf(this.query(), key);
  }

  protected isSelected(key: string, value: string): boolean {
    return this.selected(key).includes(value);
  }

  protected toggle(key: string, value: string): void {
    const current = this.selected(key);
    const next = current.includes(value) ? current.filter(v => v !== value) : [...current, value];
    this.changed.emit({ [key]: next });
  }

  protected toggleInStock(): void {
    this.changed.emit({ inStock: this.query()['inStock'] === 'true' ? null : 'true' });
  }

  protected setRating(minimum: number): void {
    this.changed.emit({ minRating: this.query()['minRating'] === String(minimum) ? null : String(minimum) });
  }

  protected applyPrice(): void {
    this.changed.emit({ minPrice: this.min().trim() || null, maxPrice: this.max().trim() || null });
  }

  protected showAll(group: string): boolean {
    return this.expanded().has(group);
  }

  protected toggleExpanded(group: string): void {
    this.expanded.update(set => {
      const next = new Set(set);
      if (!next.delete(group)) next.add(group);
      return next;
    });
  }

  protected deliveryLabel(value: string): string {
    return value === 'StorePickup' ? 'Store pickup' : 'Courier delivery';
  }
}
