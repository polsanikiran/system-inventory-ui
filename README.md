# System Inventory UI (React)

Single-page React 19 + TypeScript app (Vite) for the `SystemInventoriesController` API.

- **Grid** of every system inventory record, with a filter box on every column,
  click-to-sort headers (quantities sort by real size, so 512GB comes before 2 TB),
  and paging.
- **Inline editing:** click **Edit** on a row and change Memory, Storage, USB
  ports, Graphics, Weight, Power supply or Processor. These are the only
  editable columns, marked with a yellow line in the header. **Save** (or Enter)
  calls `PUT /api/system-inventories/{id}`; **Cancel** (or Esc) discards. Input
  lengths match the SQL column sizes.
- **Ask AI to filter:** type a request such as *"NVIDIA cards with at least
  32GB RAM under 12 kg"* and press **Apply AI filter** (or Ctrl+Enter). The API's
  AI filter agent asks Claude to turn it into conditions, which appear as chips
  you can remove one by one. AI conditions and column filters apply together.
- **Rubber duck:** an inline 32×32 SVG in the header of the shared `Layout`,
  so every page shows it. It's also the favicon.

## Run

1. Start the API (`SystemInventoryApi`):
   ```bash
   cd SystemInventoryApi
   dotnet user-secrets set "Anthropic:ApiKey" "sk-ant-..."   # for the AI filter
   dotnet run --launch-profile http                          # http://localhost:5090
   ```
2. Start the UI (requires Node 20+):
   ```bash
   cd system-inventory-ui
   npm install
   npm run dev                                               # http://localhost:5173
   ```

In dev, Vite proxies `/api` to `http://localhost:5090` (change it with
`API_PROXY_TARGET` in `.env`), so you don't need any CORS setup.

For a production build (`npm run build` → `dist/`), either serve `dist/`
behind the same host as the API, or set `VITE_API_BASE_URL` before building
and add the UI's origin to `Cors:AllowedOrigins` in the API's appsettings.

## How the AI filter works

```
textarea ─► POST /api/ai-filter { prompt, sampleValues } ─► API ─► Claude (tool call, JSON schema)
                                                                      │
grid rows ◄── UI applies conditions ◄── validated { logic, conditions[], explanation } ◄──┘
```

- The UI sends the request plus up to 15 sample values per column, so Claude
  sees how the data is actually written (e.g. `16384 MB`, `25 lbs`, `1 kW`).
- Claude must answer with a structured tool call: known columns, known operators
  (`contains`, `gte`, `isEmpty`, ...) and `and`/`or` logic. The API checks the
  answer again before it reaches the browser.
- Number comparisons understand units: memory and storage in GB, weight in kg,
  power in watts. So "under 10 kg" also excludes a "25 lbs" system.
- Claude only builds the filter. It never sees the whole table and can't change data.

## Tests

```bash
npm test     # filtering, unit conversion and sorting (Vitest)
```

## Layout

```
src/App.tsx                     State: data, column filters, AI filter, sort, save
src/components/Layout.tsx       Header with the duck (wraps every page)
src/components/DuckIcon.tsx     Inline SVG rubber duck
src/components/AiFilterBox.tsx  Multi-line AI prompt, condition chips
src/components/InventoryGrid.tsx Grid, column filters, sorting, paging, inline edit
src/lib/filtering.ts            Column/AI filtering, unit parsing, sorting
src/lib/columns.ts              Column definitions and formatting
src/api/client.ts               fetch wrappers for the API
```

The grid loads every record (in pages of 200) and filters in the browser,
which is fine for thousands of rows. For much larger tables, move the
filtering to the API.
