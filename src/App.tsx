import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchAllSystemInventories, requestAiFilter, updateSystemInventory } from './api/client';
import { AiFilterBox } from './components/AiFilterBox';
import { InventoryGrid } from './components/InventoryGrid';
import { Layout } from './components/Layout';
import {
  applyAiFilter,
  applyColumnFilters,
  sampleValues,
  sortRows,
  type ColumnFilters,
  type SortState,
} from './lib/filtering';
import type { AiFilter, ColumnKey, EditableValues, SystemInventory } from './types';

export default function App() {
  const [rows, setRows] = useState<SystemInventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filters, setFilters] = useState<ColumnFilters>({});
  const [sort, setSort] = useState<SortState | null>({ key: 'systemInventoryId', direction: 'asc' });

  const [aiFilter, setAiFilter] = useState<AiFilter | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const aiAbort = useRef<AbortController | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError(null);
    try {
      setRows(await fetchAllSystemInventories(signal));
    } catch (err) {
      if (!signal?.aborted) setLoadError(err instanceof Error ? err.message : 'Failed to load data.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  // AI conditions and column filters combine (both must match), then sort.
  const visibleRows = useMemo(
    () => sortRows(applyColumnFilters(applyAiFilter(rows, aiFilter), filters), sort),
    [rows, aiFilter, filters, sort],
  );

  const applyAi = async (prompt: string) => {
    aiAbort.current?.abort();
    const controller = new AbortController();
    aiAbort.current = controller;
    setAiBusy(true);
    setAiError(null);
    try {
      setAiFilter(await requestAiFilter(prompt, sampleValues(rows), controller.signal));
    } catch (err) {
      if (!controller.signal.aborted) setAiError(err instanceof Error ? err.message : 'AI filter failed.');
    } finally {
      if (aiAbort.current === controller) setAiBusy(false);
    }
  };

  const cancelAi = () => {
    aiAbort.current?.abort();
    setAiBusy(false);
  };

  const saveRow = async (row: SystemInventory, edits: EditableValues) => {
    const updated = await updateSystemInventory(row, edits);
    setRows((current) => current.map((r) => (r.systemInventoryId === updated.systemInventoryId ? updated : r)));
  };

  return (
    <Layout>
      <AiFilterBox
        filter={aiFilter}
        busy={aiBusy}
        error={aiError}
        onApply={applyAi}
        onCancel={cancelAi}
        onClear={() => {
          setAiFilter(null);
          setAiError(null);
        }}
        onRemoveCondition={(index) =>
          setAiFilter((f) => (f ? { ...f, conditions: f.conditions.filter((_, i) => i !== index) } : f))
        }
      />

      {loadError ? (
        <div className="alert alert--error" role="alert">
          <p>Couldn't load system inventory: {loadError}</p>
          <button type="button" className="btn" onClick={() => load()}>
            Retry
          </button>
        </div>
      ) : loading ? (
        <p className="loading" role="status">
          <span className="spinner" aria-hidden="true" /> Loading system inventory…
        </p>
      ) : (
        <InventoryGrid
          rows={visibleRows}
          totalRows={rows.length}
          filters={filters}
          onFilterChange={(key: ColumnKey, value: string) => setFilters((f) => ({ ...f, [key]: value }))}
          onClearFilters={() => setFilters({})}
          sort={sort}
          onSortChange={setSort}
          onSave={saveRow}
        />
      )}
    </Layout>
  );
}
