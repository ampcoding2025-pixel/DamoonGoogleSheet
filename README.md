# Damoon / Alipoor — catalog workflow

Separated **frontend** (Next.js CSR) and **backend** (Express + PostgreSQL).

## Layout

```
alipoor-workflow/
  frontend/          # Next.js app (admin home on :3000)
    legacy/          # old static HTML/JS (archived)
  backend/           # Express API (:3001) + db/ + embedded Postgres
  tools/             # portable Node.js
  start-db.ps1
  start-api.ps1
  start-web.ps1
```

## Run (local)

```powershell
.\start-db.ps1    # terminal 1 — keep open
.\start-api.ps1   # terminal 2
.\start-web.ps1   # terminal 3
```

## Share on LAN

```powershell
.\start-share.ps1
```

Approve the Windows Firewall UAC prompt if shown. Share **one** URL (UI proxies `/api`):

- Wi‑Fi example: `http://192.168.247.105:3000`
- Ethernet example: `http://192.168.225.196:3000`

Devices must be on the same network. Keep the DB/API/UI processes running while sharing.
