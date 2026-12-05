# Sepidar inventory integration

Uses the Sepidar Woo / V2 HTTP API (docs v6.0.3) with company `Token` + `password` headers.

**Never commit real Token/password.** Put them only in `backend/.env` (gitignored).

## Endpoints wired in this app

| Mode | Path | Use |
|------|------|-----|
| **GetInventory** (default) | `GET /V2/GetInventory` | Stock + prices + unit + groups + tracing |
| FindItemInventory | `GET /Woo/FindItemInventory` | Simple warehouse stock |
| GetItemList | `GET /Woo/GetItemList` | Catalog + qty + Fee1/Fee2 |

Pagination: `Offset` / `offset` starts at **1**; client keeps requesting until an empty or short page.

## Auth headers (every request)

```
Content-Type: application/json
Token: YOUR_COMPANY_TOKEN
password: YOUR_COMPANY_PASSWORD
```

Configure via `backend/.env` (see `.env.example`):

```
SEPIDAR_BASE_URL=http://{hostip}
SEPIDAR_TOKEN=...
SEPIDAR_PASSWORD=...
SEPIDAR_STOCK_CODE=1
SEPIDAR_PAGE_SIZE=100
```

## End-to-end test sequence

1. Fill `.env` with real host / token / password / warehouse code.
2. Restart backend.
3. Probe:

```http
POST /api/integrations/sepidar/probe
```

4. Sync:

```http
POST /api/integrations/sepidar/sync
Content-Type: application/json

{
  "mode": "GetInventory",
  "stockCode": "1",
  "force": true,
  "stockDisplay": "sum"
}
```

`stockDisplay`:
- `"sum"` (default) — `products.stock` = sum of all synced warehouses
- `"primary"` — `products.stock` = qty for the synced `stockCode` only

5. Verify:
- `fetched` / `updated` counts
- `ItemCode` matches `products.code`
- zero-qty rows appear in `zeroQtyUpdated`
- unmatched codes listed in `unmatchedRows` (also stored in `SyncLog` entity=`unmatched`)
- `attrs.sepidar.warehouses[<StockCode>]` holds per-warehouse qty/prices

## Sync write model (multi-warehouse safe)

For each Sepidar row matched by `ItemCode === products.code`:

| Field | Behavior |
|-------|----------|
| `attrs.sepidar.warehouses[StockCode]` | **Merged** — other warehouses kept |
| `attrs.sepidar.totalQuantity` | Sum of warehouse quantities |
| `products.stock` | From `stockDisplay` (`sum` or `primary`), **including 0** |
| `products.stockSource` | `"sepidar"` |
| Zero `Quantity` | **Always written** (never skipped) |
| Unmatched `ItemCode` | Returned + logged to `SyncLog` (not silent) |

Optional: `"updateListPrice": true` copies `TomanPrice` into `listPrice` when empty (or always with `forceListPrice`).

## Enable connection

```http
POST /api/integrations/{id}/enable
{ "enabled": true }
```

Or pass `"force": true` on sync while disabled.

## Code map

| File | Role |
|------|------|
| `src/integrations/sepidarClient.js` | HTTP client, auth, pagination, 3 endpoints |
| `src/integrations/sepidar.js` | Probe + sync into Prisma products |
| `POST /api/integrations/sepidar/probe` | Connectivity check |
| `POST /api/integrations/sepidar/sync` | Full / filtered inventory sync |
