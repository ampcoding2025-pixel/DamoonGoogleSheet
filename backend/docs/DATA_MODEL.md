# Catalog data model (code-first · Prisma)

Source of truth for structure: Damoon Google Sheets workbook  
`https://docs.google.com/spreadsheets/d/1jF6YA_ozRZIIOa0xpBWaVUqlD2BLblCfW-N3PZrWi6U`

## Entities & relationships

```
Domain (کمپرسور | برق)
  └── Category          ← PLIST mid groups (منیروپ, اسکرال, MCB, …)
        └── CategoryNode (tree; leaves = families e.g. 11107)
              └── SkuSheet (detail sheet bucket)
                    └── Product
                          ├── Inquiry → Supplier   (L / D- / T / P per quote)
                          └── ProductSubstitute
ProductType ──< ProductTypeAttribute
Brand / Unit / PaymentTerm → Product

ExternalConnection → SyncLog
  providers: google_sheets | sepidar | custom_http
```

| Sheet | Maps to |
|-------|---------|
| PLIST_Compressor | Domain کمپرسور → Category → CategoryNode (families) |
| PLIST_Protective | Domain برق → Category → CategoryNode |
| MT دانفوس (family detail) | SkuSheet + Product + Inquiry (آسه / صابکوتک) + type attrs |
| Total_Goods | Products + hierarchy JSON + supplier slots + substitutes |

## ORM

**Prisma 5** (code-first `prisma/schema.prisma` → `prisma db push` / migrate).

```bash
npm run db:generate
npm run db:push
npm run db:import          # CSV exports under ../../ (workspace root)
# or one-shot:
npm run db:migrate-sheets
```

## External systems

| Provider | Purpose | Env |
|----------|---------|-----|
| `google_sheets` | Live pull of master workbook | `GOOGLE_SERVICE_ACCOUNT_JSON` |
| `sepidar` | Read-only stock → `products.stock` | `SEPIDAR_BASE_URL`, `SEPIDAR_API_KEY` |

API:

- `GET /api/integrations`
- `POST /api/integrations/:id/enable` `{ "enabled": true }`
- `POST /api/integrations/google/sync`
- `POST /api/integrations/sepidar/sync`

CSV import works offline from exported files. Live Google sync needs a service account with access to the private spreadsheet (export URL returns 401 without auth).
