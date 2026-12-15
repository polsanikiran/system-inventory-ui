import type { ColumnKey, EditableColumn, SystemInventory } from '../types';

export type ColumnKind = 'number' | 'text' | 'boolean' | 'date';

export interface ColumnDef {
  key: ColumnKey;
  label: string;
  kind: ColumnKind;
  /** Max length from the SQL schema, for editable columns. */
  maxLength?: number;
  width?: number;
}

export const COLUMNS: ColumnDef[] = [
  { key: 'systemInventoryId', label: 'ID', kind: 'number', width: 70 },
  { key: 'inventoryFeedId', label: 'Feed', kind: 'number', width: 70 },
  { key: 'memory', label: 'Memory', kind: 'text', maxLength: 20, width: 110 },
  { key: 'storage', label: 'Storage', kind: 'text', maxLength: 50, width: 160 },
  { key: 'usbPorts', label: 'USB ports', kind: 'text', maxLength: 150, width: 230 },
  { key: 'graphics', label: 'Graphics', kind: 'text', maxLength: 100, width: 220 },
  { key: 'weight', label: 'Weight', kind: 'text', maxLength: 20, width: 100 },
  { key: 'powerSupply', label: 'Power supply', kind: 'text', maxLength: 20, width: 120 },
  { key: 'processor', label: 'Processor', kind: 'text', maxLength: 100, width: 210 },
  { key: 'errored', label: 'Errored', kind: 'boolean', width: 90 },
  { key: 'errorMessage', label: 'Error message', kind: 'text', width: 220 },
  { key: 'createdOn', label: 'Created', kind: 'date', width: 150 },
  { key: 'createdBy', label: 'Created by', kind: 'text', width: 130 },
  { key: 'modifiedOn', label: 'Modified', kind: 'date', width: 150 },
  { key: 'modifiedBy', label: 'Modified by', kind: 'text', width: 130 },
];

export const MAX_LENGTH: Record<EditableColumn, number> = {
  memory: 20,
  storage: 50,
  usbPorts: 150,
  graphics: 100,
  weight: 20,
  powerSupply: 20,
  processor: 100,
};

/** API dates are UTC without a zone suffix (SQL datetime); treat them as UTC. */
export function parseApiDate(value: string): Date {
  return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`);
}

export function formatDate(value: string): string {
  const d = parseApiDate(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Text shown in a cell, also used for column "contains" filters. */
export function displayValue(row: SystemInventory, column: ColumnDef): string {
  const raw = row[column.key];
  if (raw === null || raw === undefined) return '';
  if (column.kind === 'boolean') return raw ? 'Yes' : 'No';
  if (column.kind === 'date') return formatDate(String(raw));
  return String(raw);
}
