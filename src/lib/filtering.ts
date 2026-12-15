import type { AiFilter, AiFilterCondition, ColumnKey, SystemInventory } from '../types';
import { COLUMNS, displayValue, parseApiDate, type ColumnDef } from './columns';

/** Column filter values typed in the grid header. Booleans use 'all' | 'yes' | 'no'. */
export type ColumnFilters = Partial<Record<ColumnKey, string>>;

const COLUMN_BY_KEY = new Map(COLUMNS.map((c) => [c.key, c]));

/** Lower-case, and turn non-breaking/odd spaces into normal spaces so "Intel Core" matches "Intel Core". */
export function normalizeText(value: string): string {
  return value.replace(/[   \s]+/g, ' ').trim().toLowerCase();
}

// ---------- Column filters (header row) ----------

export function applyColumnFilters(rows: SystemInventory[], filters: ColumnFilters): SystemInventory[] {
  const active = Object.entries(filters).filter(([, v]) => v !== undefined && v !== '' && v !== 'all') as [
    ColumnKey,
    string,
  ][];
  if (active.length === 0) return rows;

  return rows.filter((row) =>
    active.every(([key, filter]) => {
      const column = COLUMN_BY_KEY.get(key);
      if (!column) return true;

      if (column.kind === 'boolean') {
        return filter === 'yes' ? row[key] === true : row[key] === false;
      }

      if (column.kind === 'number') {
        // Exact match for IDs ("12"), otherwise contains.
        const text = String(row[key] ?? '');
        return /^\d+$/.test(filter.trim()) ? text === filter.trim() : text.includes(filter.trim());
      }

      return normalizeText(displayValue(row, column)).includes(normalizeText(filter));
    }),
  );
}

// ---------- Unit-aware number extraction (used by AI gt/gte/lt/lte) ----------

/**
 * Pulls the first number out of a messy text value and converts it to a base unit:
 * memory -> GB, storage -> GB (1 TB = 1000 GB), weight -> kg, powerSupply -> watts.
 * Handles comma decimals ("9,5 kg") and unit variants ("16384 MB", "25 lbs", "1 kW").
 */
export function parseQuantity(column: ColumnKey, value: string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const text = value.replace(/ /g, ' ');
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*([a-zA-Z]+)?/);
  if (!match) return null;

  const n = Number.parseFloat(match[1].replace(',', '.'));
  if (Number.isNaN(n)) return null;
  const unit = (match[2] ?? '').toLowerCase();

  switch (column) {
    case 'memory':
    case 'storage':
      if (unit.startsWith('tb') || unit === 't') return n * 1000;
      if (unit.startsWith('mb')) return column === 'memory' ? n / 1024 : n / 1000;
      return n; // GB or no unit
    case 'weight':
      if (unit.startsWith('lb') || unit.startsWith('pound')) return n * 0.453592;
      if (unit === 'g' || unit.startsWith('gram')) return n / 1000;
      if (unit.startsWith('oz')) return n * 0.0283495;
      return n; // kg or no unit
    case 'powerSupply':
      if (unit.startsWith('kw')) return n * 1000;
      return n; // W / Watt or no unit
    default:
      return n;
  }
}

// ---------- AI filter conditions ----------

function compare(column: ColumnDef, row: SystemInventory, condition: AiFilterCondition): number | null {
  const raw = row[column.key];
  const target = condition.value ?? '';

  if (column.kind === 'date') {
    const left = parseApiDate(String(raw)).getTime();
    const right = Date.parse(target);
    return Number.isNaN(left) || Number.isNaN(right) ? null : left - right;
  }

  const left = column.kind === 'number' ? Number(raw) : parseQuantity(column.key, raw as string | null);
  const right = Number.parseFloat(target.replace(',', '.'));
  if (left === null || Number.isNaN(left) || Number.isNaN(right)) return null;
  return left - right;
}

export function matchesCondition(row: SystemInventory, condition: AiFilterCondition): boolean {
  const column = COLUMN_BY_KEY.get(condition.column);
  if (!column) return true; // unknown column: ignore rather than hide everything

  const raw = row[column.key];
  const text = column.kind === 'boolean' ? String(raw) : normalizeText(raw === null ? '' : String(raw));
  const value = normalizeText(condition.value ?? '');

  switch (condition.operator) {
    case 'isEmpty':
      return text === '';
    case 'isNotEmpty':
      return text !== '';
    case 'contains':
      return text.includes(value);
    case 'notContains':
      return !text.includes(value);
    case 'equals':
      return text === value;
    case 'notEquals':
      return text !== value;
    case 'startsWith':
      return text.startsWith(value);
    case 'endsWith':
      return text.endsWith(value);
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      const diff = compare(column, row, condition);
      if (diff === null) return false; // value couldn't be read as a number: exclude
      if (condition.operator === 'gt') return diff > 0;
      if (condition.operator === 'gte') return diff >= 0;
      if (condition.operator === 'lt') return diff < 0;
      return diff <= 0;
    }
    default:
      return true;
  }
}

export function applyAiFilter(rows: SystemInventory[], filter: AiFilter | null): SystemInventory[] {
  if (!filter || filter.conditions.length === 0) return rows;
  return rows.filter((row) =>
    filter.logic === 'or'
      ? filter.conditions.some((c) => matchesCondition(row, c))
      : filter.conditions.every((c) => matchesCondition(row, c)),
  );
}

// ---------- Sorting ----------

export interface SortState {
  key: ColumnKey;
  direction: 'asc' | 'desc';
}

export function sortRows(rows: SystemInventory[], sort: SortState | null): SystemInventory[] {
  if (!sort) return rows;
  const column = COLUMN_BY_KEY.get(sort.key);
  if (!column) return rows;
  const factor = sort.direction === 'asc' ? 1 : -1;

  const key = (row: SystemInventory): number | string => {
    const raw = row[column.key];
    if (raw === null || raw === undefined || raw === '') return '';
    if (column.kind === 'number') return Number(raw);
    if (column.kind === 'boolean') return raw ? 1 : 0;
    if (column.kind === 'date') return parseApiDate(String(raw)).getTime();
    // Sort quantities by their real size ("512GB" < "2 TB").
    const q = ['memory', 'storage', 'weight', 'powerSupply'].includes(column.key)
      ? parseQuantity(column.key, String(raw))
      : null;
    return q ?? normalizeText(String(raw));
  };

  return [...rows].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    if (ka === '' && kb !== '') return 1; // empty values always last
    if (kb === '' && ka !== '') return -1;
    if (typeof ka === 'number' && typeof kb === 'number') return (ka - kb) * factor;
    return String(ka).localeCompare(String(kb), undefined, { numeric: true }) * factor;
  });
}

/** Distinct sample values per column, sent to the AI so it matches how the data is written. */
export function sampleValues(rows: SystemInventory[], perColumn = 15): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const column of COLUMNS) {
    const seen = new Set<string>();
    for (const row of rows) {
      const raw = row[column.key];
      if (raw === null || raw === undefined || raw === '') continue;
      seen.add(String(raw));
      if (seen.size >= perColumn) break;
    }
    result[column.key] = [...seen];
  }
  return result;
}
