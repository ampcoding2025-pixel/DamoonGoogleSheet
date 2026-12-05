# Backend (Express + PostgreSQL)

API-only service. Schema lives in `db/schema.sql`.

## Quick start (embedded Postgres)

```powershell
npm install
npm run db:embedded   # keep running
# other terminal:
npm run db:seed
npm start
```

API: http://127.0.0.1:3001/api/health  
CORS: `http://127.0.0.1:3000` (Next.js frontend)
