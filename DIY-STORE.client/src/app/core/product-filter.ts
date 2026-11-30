/**
 * Filtrul avansat al listei de produse: conditii legate prin AND / OR, citite de la stanga la dreapta,
 * cu AND mai puternic decat OR. Se pastreaza in adresa ca text:
 * "camp,operator,valoare;and;camp,operator,valoare" (valoarea codata URL), la fel ca pe server.
 */
export type FilterField = 'price' | 'stock' | 'model' | 'supplier' | 'delivery';
export type FilterJoin = 'and' | 'or';

export interface FilterRow {
  /** Cum se leaga de conditia de deasupra (ignorat la prima). */
  join: FilterJoin;
  field: FilterField;
  op: string;
  value: string;
}

export interface FieldDefinition {
  label: string;
  input: 'number' | 'text' | 'delivery';
  operators: { op: string; label: string }[];
}

export const FIELDS: Record<FilterField, FieldDefinition> = {
  price: {
    label: 'Price (RON)',
    input: 'number',
    operators: [
      { op: 'gte', label: 'at least' },
      { op: 'lte', label: 'at most' },
      { op: 'eq', label: 'equals' },
    ],
  },
  stock: {
    label: 'Stock',
    input: 'number',
    operators: [
      { op: 'gte', label: 'at least' },
      { op: 'lte', label: 'at most' },
      { op: 'eq', label: 'equals' },
    ],
  },
  model: {
    label: 'Model',
    input: 'text',
    operators: [
      { op: 'contains', label: 'contains' },
      { op: 'eq', label: 'is' },
    ],
  },
  supplier: {
    label: 'Supplier',
    input: 'text',
    operators: [
      { op: 'eq', label: 'is' },
      { op: 'contains', label: 'contains' },
    ],
  },
  delivery: {
    label: 'Delivery',
    input: 'delivery',
    operators: [{ op: 'eq', label: 'is available as' }],
  },
};

export const FIELD_NAMES = Object.keys(FIELDS) as FilterField[];

export const DELIVERY_VALUES = [
  { value: 'Courier', label: 'Courier' },
  { value: 'StorePickup', label: 'Store pickup' },
];

export function newRow(field: FilterField = 'price', join: FilterJoin = 'and'): FilterRow {
  return { join, field, op: FIELDS[field].operators[0].op, value: field === 'delivery' ? 'Courier' : '' };
}

/** Citeste textul din adresa; ce nu se intelege se ignora (serverul valideaza oricum ce primeste). */
export function parseFilter(text: string | null | undefined): FilterRow[] {
  if (!text) return [];
  const rows: FilterRow[] = [];
  const tokens = text.split(';');
  let join: FilterJoin = 'and';
  for (let i = 0; i < tokens.length; i++) {
    if (i % 2 === 1) {
      join = tokens[i].trim().toLowerCase() === 'or' ? 'or' : 'and';
      continue;
    }
    const parts = tokens[i].split(',');
    if (parts.length !== 3) continue;
    const field = parts[0].trim().toLowerCase() as FilterField;
    if (!(field in FIELDS)) continue;
    let value = parts[2];
    try {
      value = decodeURIComponent(parts[2]);
    } catch {
      continue;
    }
    rows.push({ join: rows.length === 0 ? 'and' : join, field, op: parts[1].trim().toLowerCase(), value });
  }
  return rows;
}

/** Textul pentru adresa; conditiile fara valoare se omit. */
export function serializeFilter(rows: readonly FilterRow[]): string {
  const parts: string[] = [];
  for (const row of rows) {
    const value = row.value.trim();
    if (value === '') continue;
    if (parts.length > 0) parts.push(row.join);
    parts.push(`${row.field},${row.op},${encodeURIComponent(value)}`);
  }
  return parts.join(';');
}

/** Textul unei singure conditii, pentru afisare ("Price (RON) at least 100"). */
export function describeRow(row: FilterRow): string {
  const def = FIELDS[row.field];
  const op = def.operators.find(o => o.op === row.op)?.label ?? row.op;
  const value =
    row.field === 'delivery'
      ? (DELIVERY_VALUES.find(d => d.value === row.value)?.label ?? row.value)
      : def.input === 'text'
        ? `"${row.value}"`
        : row.value;
  return `${def.label} ${op} ${value}`;
}

export function describeFilter(rows: readonly FilterRow[]): string {
  return rows.map((row, i) => (i === 0 ? '' : `${row.join.toUpperCase()} `) + describeRow(row)).join(' ');
}

/** Mesajul de eroare pentru conditiile completate gresit, sau null daca totul e in regula. */
export function validateRows(rows: readonly FilterRow[]): string | null {
  for (const row of rows) {
    const value = row.value.trim();
    if (value === '') return 'Fill in a value for every condition, or remove it.';
    if (FIELDS[row.field].input === 'number' && !(Number(value) >= 0)) {
      return `${FIELDS[row.field].label} needs a number of at least 0.`;
    }
  }
  return null;
}
