import type { AiFilter, EditableValues, PagedResult, SystemInventory } from '../types';

/** Empty in dev (Vite proxies /api to the .NET API). Set VITE_API_BASE_URL for other origins. */
const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

/** Error carrying the ProblemDetails "detail" or "title" from the API. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}), ...init?.headers },
  });

  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const problem = await response.json();
      const validation = problem.errors
        ? Object.values(problem.errors as Record<string, string[]>).flat().join(' ')
        : '';
      message = validation || problem.detail || problem.title || message;
    } catch {
      // body wasn't JSON; keep the status text
    }
    throw new ApiError(message, response.status);
  }

  return (await response.json()) as T;
}

/** Loads every page from GET /api/system-inventories so the grid can filter all rows client-side. */
export async function fetchAllSystemInventories(signal?: AbortSignal): Promise<SystemInventory[]> {
  const pageSize = 200; // API maximum
  const first = await request<PagedResult<SystemInventory>>(
    `/api/system-inventories?page=1&pageSize=${pageSize}`,
    { signal },
  );

  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) =>
      request<PagedResult<SystemInventory>>(`/api/system-inventories?page=${i + 2}&pageSize=${pageSize}`, { signal }),
    ),
  );

  return [first, ...rest].flatMap((p) => p.items);
}

/**
 * PUT /api/system-inventories/{id}. PUT replaces the record, so the non-editable fields
 * (feed, errored, errorMessage) are sent back unchanged with the edited ones.
 */
export function updateSystemInventory(row: SystemInventory, edits: EditableValues): Promise<SystemInventory> {
  return request<SystemInventory>(`/api/system-inventories/${row.systemInventoryId}`, {
    method: 'PUT',
    body: JSON.stringify({
      inventoryFeedId: row.inventoryFeedId,
      errored: row.errored,
      errorMessage: row.errorMessage,
      ...edits,
    }),
  });
}

/** POST /api/ai-filter: the API asks Claude to turn free text into filter conditions. */
export function requestAiFilter(
  prompt: string,
  sampleValues: Record<string, string[]>,
  signal?: AbortSignal,
): Promise<AiFilter> {
  return request<AiFilter>('/api/ai-filter', {
    method: 'POST',
    body: JSON.stringify({ prompt, sampleValues }),
    signal,
  });
}
