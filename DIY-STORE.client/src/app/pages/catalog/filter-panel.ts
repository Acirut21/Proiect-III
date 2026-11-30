import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import {
  DELIVERY_VALUES,
  FIELD_NAMES,
  FIELDS,
  FilterField,
  FilterJoin,
  FilterRow,
  describeFilter,
  newRow,
  parseFilter,
  serializeFilter,
  validateRows,
} from '../../core/product-filter';

/**
 * Panoul de filtre avansate: conditii pe pret, stoc, model, furnizor si livrare, legate prin AND / OR.
 * Starea reala traieste in adresa paginii; panoul doar o citeste (`value`) si anunta ce s-a aplicat (`applied`).
 */
@Component({
  selector: 'app-filter-panel',
  templateUrl: './filter-panel.html',
})
export class FilterPanel {
  /** Filtrul curent din adresa (text serializat). */
  readonly value = input<string>('');
  readonly suppliers = input<string[]>([]);
  readonly models = input<string[]>([]);
  readonly applied = output<string>();

  protected readonly fieldNames = FIELD_NAMES;
  protected readonly fields = FIELDS;
  protected readonly deliveryValues = DELIVERY_VALUES;

  /** Randurile din editor; se reiau din adresa de fiecare data cand aceasta se schimba. */
  protected readonly rows = linkedSignal<FilterRow[]>(() => parseFilter(this.value()));
  protected readonly open = linkedSignal(() => this.value() !== '');
  protected readonly error = signal<string | null>(null);

  protected readonly activeRows = computed(() => parseFilter(this.value()));
  protected readonly activeText = computed(() => describeFilter(this.activeRows()));

  protected toggle(): void {
    if (this.open() && this.rows().length === 0) this.open.set(false);
    else this.open.update(v => !v);
    if (this.open() && this.rows().length === 0) this.add();
  }

  protected add(): void {
    this.rows.update(rows => [...rows, newRow('price', 'and')]);
  }

  protected remove(index: number): void {
    this.rows.update(rows => rows.filter((_, i) => i !== index));
    this.error.set(null);
  }

  protected setJoin(index: number, join: string): void {
    this.patch(index, { join: join === 'or' ? 'or' : 'and' as FilterJoin });
  }

  protected setField(index: number, field: string): void {
    const row = newRow(field as FilterField, this.rows()[index].join);
    this.rows.update(rows => rows.map((r, i) => (i === index ? row : r)));
  }

  protected setOp(index: number, op: string): void {
    this.patch(index, { op });
  }

  protected setValue(index: number, value: string): void {
    this.patch(index, { value });
  }

  protected apply(): void {
    const message = validateRows(this.rows());
    this.error.set(message);
    if (message) return;
    this.applied.emit(serializeFilter(this.rows()));
  }

  protected clear(): void {
    this.rows.set([]);
    this.error.set(null);
    this.open.set(false);
    this.applied.emit('');
  }

  private patch(index: number, change: Partial<FilterRow>): void {
    this.rows.update(rows => rows.map((r, i) => (i === index ? { ...r, ...change } : r)));
  }
}
