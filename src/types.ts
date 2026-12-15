/** Mirrors SystemInventoryResponse from the .NET API (camelCase JSON). */
export interface SystemInventory {
  systemInventoryId: number;
  inventoryFeedId: number;
  memory: string | null;
  storage: string | null;
  usbPorts: string | null;
  graphics: string | null;
  weight: string | null;
  powerSupply: string | null;
  processor: string | null;
  errored: boolean;
  errorMessage: string | null;
  createdOn: string;
  createdBy: string;
  modifiedOn: string;
  modifiedBy: string;
}

export type ColumnKey = keyof SystemInventory;

/** The only columns users may edit (sent to PUT /api/system-inventories/{id}). */
export const EDITABLE_COLUMNS = [
  'memory',
  'storage',
  'usbPorts',
  'graphics',
  'weight',
  'powerSupply',
  'processor',
] as const satisfies readonly ColumnKey[];

export type EditableColumn = (typeof EDITABLE_COLUMNS)[number];
export type EditableValues = Record<EditableColumn, string>;

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export type AiOperator =
  | 'contains'
  | 'notContains'
  | 'equals'
  | 'notEquals'
  | 'startsWith'
  | 'endsWith'
  | 'isEmpty'
  | 'isNotEmpty'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte';

export interface AiFilterCondition {
  column: ColumnKey;
  operator: AiOperator;
  value: string | null;
}

export interface AiFilter {
  logic: 'and' | 'or';
  conditions: AiFilterCondition[];
  explanation: string | null;
}
