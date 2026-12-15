import { useEffect, useMemo, useState } from 'react';
import type { ColumnKey, EditableColumn, EditableValues, SystemInventory } from '../types';
import { EDITABLE_COLUMNS } from '../types';
import { COLUMNS, MAX_LENGTH, displayValue } from '../lib/columns';
import type { ColumnFilters, SortState } from '../lib/filtering';

const PAGE_SIZES = [25, 50, 100];
const isEditable = (key: ColumnKey): key is EditableColumn => (EDITABLE_COLUMNS as readonly string[]).includes(key);

interface Props {
  rows: SystemInventory[];
  totalRows: number;
  filters: ColumnFilters;
  onFilterChange: (key: ColumnKey, value: string) => void;
  onClearFilters: () => void;
  sort: SortState | null;
  onSortChange: (sort: SortState | null) => void;
  onSave: (row: SystemInventory, edits: EditableValues) => Promise<void>;
}

export function InventoryGrid({
  rows,
  totalRows,
  filters,
  onFilterChange,
  onClearFilters,
  sort,
  onSortChange,
  onSave,
}: Props) {
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(1);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<EditableValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  useEffect(() => {
    if (page > pageCount) setPage(pageCount); // filters shrank the list
  }, [page, pageCount]);

  const pageRows = useMemo(() => rows.slice((page - 1) * pageSize, page * pageSize), [rows, page, pageSize]);
  const hasColumnFilters = Object.values(filters).some((v) => v && v !== 'all');

  const startEdit = (row: SystemInventory) => {
    setEditingId(row.systemInventoryId);
    setDraft(
      Object.fromEntries(EDITABLE_COLUMNS.map((k) => [k, row[k] ?? ''])) as EditableValues,
    );
    setSaveError(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
    setSaveError(null);
  };

  const save = async (row: SystemInventory) => {
    if (!draft) return;
    setSaving(true);
    setSaveError(null);
    try {
      await onSave(row, draft);
      cancelEdit();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const toggleSort = (key: ColumnKey) => {
    if (sort?.key !== key) onSortChange({ key, direction: 'asc' });
    else if (sort.direction === 'asc') onSortChange({ key, direction: 'desc' });
    else onSortChange(null);
  };

  return (
    <section className="grid-panel" aria-label="System inventory">
      <div className="grid-toolbar">
        <span>
          Showing <strong>{rows.length}</strong> of {totalRows} records
        </span>
        <button type="button" className="btn btn--small" disabled={!hasColumnFilters} onClick={onClearFilters}>
          Clear column filters
        </button>
      </div>

      <div className="grid-scroll">
        <table className="grid">
          <thead>
            <tr>
              <th className="col-actions sticky-left" scope="col">
                Actions
              </th>
              {COLUMNS.map((c) => {
                const sorted = sort?.key === c.key ? sort.direction : null;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    style={{ minWidth: c.width, width: c.width }}
                    aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'}
                    className={isEditable(c.key) ? 'col-editable' : undefined}
                  >
                    <button type="button" className="sort-btn" onClick={() => toggleSort(c.key)}>
                      {c.label}
                      <span className="sort-icon" aria-hidden="true">
                        {sorted === 'asc' ? '▲' : sorted === 'desc' ? '▼' : '↕'}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
            <tr className="filter-row">
              <th className="col-actions sticky-left">
                <span className="visually-hidden">Filters</span>
              </th>
              {COLUMNS.map((c) => (
                <th key={c.key}>
                  {c.kind === 'boolean' ? (
                    <select
                      aria-label={`Filter ${c.label}`}
                      value={filters[c.key] ?? 'all'}
                      onChange={(e) => onFilterChange(c.key, e.target.value)}
                    >
                      <option value="all">All</option>
                      <option value="yes">Yes</option>
                      <option value="no">No</option>
                    </select>
                  ) : (
                    <input
                      type="search"
                      size={1}
                      aria-label={`Filter ${c.label}`}
                      placeholder="Filter…"
                      value={filters[c.key] ?? ''}
                      onChange={(e) => onFilterChange(c.key, e.target.value)}
                    />
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {pageRows.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length + 1} className="empty">
                  No records match the current filters.
                </td>
              </tr>
            )}

            {pageRows.map((row) => {
              const editing = editingId === row.systemInventoryId;
              return (
                <tr key={row.systemInventoryId} className={editing ? 'row--editing' : row.errored ? 'row--errored' : undefined}>
                  <td className="col-actions sticky-left">
                    {editing ? (
                      <div className="row-actions">
                        <button type="button" className="btn btn--primary btn--small" disabled={saving} onClick={() => save(row)}>
                          {saving ? 'Saving…' : 'Save'}
                        </button>
                        <button type="button" className="btn btn--small" disabled={saving} onClick={cancelEdit}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--small"
                        disabled={editingId !== null}
                        onClick={() => startEdit(row)}
                        aria-label={`Edit record ${row.systemInventoryId}`}
                      >
                        Edit
                      </button>
                    )}
                  </td>

                  {COLUMNS.map((c) => {
                    if (editing && draft && isEditable(c.key)) {
                      const key = c.key;
                      return (
                        <td key={key} className="cell--editing">
                          <input
                            type="text"
                            size={1}
                            aria-label={c.label}
                            value={draft[key]}
                            maxLength={MAX_LENGTH[key]}
                            autoFocus={key === EDITABLE_COLUMNS[0]}
                            onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') save(row);
                              if (e.key === 'Escape') cancelEdit();
                            }}
                          />
                        </td>
                      );
                    }

                    const text = displayValue(row, c);
                    return (
                      <td key={c.key} className={c.kind === 'number' ? 'num' : undefined} title={text}>
                        {c.kind === 'boolean' ? (
                          <span className={`badge ${row.errored ? 'badge--error' : 'badge--ok'}`}>{text}</span>
                        ) : (
                          text || <span className="muted">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {saveError && (
        <p className="alert alert--error" role="alert">
          Couldn't save record {editingId}: {saveError}
        </p>
      )}

      <div className="pager">
        <label>
          Rows per page{' '}
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            {PAGE_SIZES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <button type="button" className="btn btn--small" disabled={page <= 1} onClick={() => setPage(1)} aria-label="First page">
          «
        </button>
        <button type="button" className="btn btn--small" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous page">
          ‹
        </button>
        <span>
          Page {page} of {pageCount}
        </span>
        <button type="button" className="btn btn--small" disabled={page >= pageCount} onClick={() => setPage(page + 1)} aria-label="Next page">
          ›
        </button>
        <button type="button" className="btn btn--small" disabled={page >= pageCount} onClick={() => setPage(pageCount)} aria-label="Last page">
          »
        </button>
      </div>
    </section>
  );
}
