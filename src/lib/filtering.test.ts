import { describe, expect, it } from 'vitest';
import type { SystemInventory } from '../types';
import { applyAiFilter, applyColumnFilters, parseQuantity, sortRows } from './filtering';

const row = (id: number, overrides: Partial<SystemInventory> = {}): SystemInventory => ({
  systemInventoryId: id,
  inventoryFeedId: 1,
  memory: '32GB',
  storage: '2 TB NVMe SSD',
  usbPorts: '2 × USB-C',
  graphics: 'NVIDIA GeForce RTX 5070 12GB',
  weight: '11.7 kg',
  powerSupply: '750 Watt',
  processor: 'Intel Core Ultra 7 265K',
  errored: false,
  errorMessage: null,
  createdOn: '2026-12-01T10:00:00',
  createdBy: 'api',
  modifiedOn: '2026-12-01T10:00:00',
  modifiedBy: 'api',
  ...overrides,
});

const rows = [
  row(1),
  row(2, { memory: '16384 MB', graphics: 'AMD Radeon RX 7800 XT', weight: '25 lbs', powerSupply: '1 kW', errored: true }),
  row(3, { memory: '64 Gb', storage: '512GB SSD', weight: '9,5 kg', processor: 'AMD Ryzen 9 9950X', graphics: null }),
];

describe('parseQuantity', () => {
  it('converts units to base units', () => {
    expect(parseQuantity('memory', '16384 MB')).toBe(16);
    expect(parseQuantity('memory', '64 Gb')).toBe(64);
    expect(parseQuantity('storage', '2 TB NVMe SSD')).toBe(2000);
    expect(parseQuantity('weight', '25 lbs')).toBeCloseTo(11.34, 2);
    expect(parseQuantity('weight', '9,5 kg')).toBe(9.5);
    expect(parseQuantity('powerSupply', '1 kW')).toBe(1000);
    expect(parseQuantity('memory', '-')).toBeNull();
  });
});

describe('applyColumnFilters', () => {
  it('matches text case-insensitively and ignores non-breaking spaces', () => {
    expect(applyColumnFilters(rows, { processor: 'amd ryzen' }).map((r) => r.systemInventoryId)).toEqual([3]);
  });

  it('filters booleans and exact ids', () => {
    expect(applyColumnFilters(rows, { errored: 'yes' }).map((r) => r.systemInventoryId)).toEqual([2]);
    expect(applyColumnFilters(rows, { systemInventoryId: '1' }).map((r) => r.systemInventoryId)).toEqual([1]);
  });

  it('combines filters with AND', () => {
    expect(applyColumnFilters(rows, { graphics: 'nvidia', memory: '32' }).map((r) => r.systemInventoryId)).toEqual([1]);
  });
});

describe('applyAiFilter', () => {
  it('applies unit-aware numeric conditions with AND', () => {
    const result = applyAiFilter(rows, {
      logic: 'and',
      explanation: null,
      conditions: [
        { column: 'memory', operator: 'gte', value: '32' },
        { column: 'weight', operator: 'lt', value: '10' },
      ],
    });
    expect(result.map((r) => r.systemInventoryId)).toEqual([3]);
  });

  it('supports OR, isEmpty and booleans', () => {
    const result = applyAiFilter(rows, {
      logic: 'or',
      explanation: null,
      conditions: [
        { column: 'graphics', operator: 'isEmpty', value: null },
        { column: 'errored', operator: 'equals', value: 'true' },
      ],
    });
    expect(result.map((r) => r.systemInventoryId)).toEqual([2, 3]);
  });

  it('shows everything when there are no conditions', () => {
    expect(applyAiFilter(rows, { logic: 'and', explanation: null, conditions: [] })).toHaveLength(3);
  });
});

describe('sortRows', () => {
  it('sorts quantities by real size', () => {
    const sorted = sortRows(rows, { key: 'memory', direction: 'asc' });
    expect(sorted.map((r) => r.systemInventoryId)).toEqual([2, 1, 3]);
  });
});
