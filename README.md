# L100 Contacts (AMECOL100)

React + Vite + Tailwind + Neon Postgres + Vercel API routes.

## Fix 500 on POST /api/submit

The 500 almost always means one of these:

### 1. DATABASE_URL not set on Vercel (most common)

1. Vercel Dashboard → your project → **Settings** → **Environment Variables**
2. Add:

| Name | Value | Environments |
|------|--------|--------------|
| `DATABASE_URL` | `postgresql://user:pass@ep-xxx.region.aws.neon.tech/neondb?sslmode=require` | Production, Preview, Development |

3. Copy the string from Neon Console → **Connect** (use the **pooled** connection string is fine with `@neondatabase/serverless`)
4. **Redeploy** after saving env vars (Deployments → … → Redeploy)

### 2. Table missing

In Neon → **SQL Editor** run:

```sql
CREATE TABLE IF NOT EXISTS contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  level TEXT NOT NULL DEFAULT 'L100',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS contacts_whatsapp_unique ON contacts (whatsapp);
CREATE UNIQUE INDEX IF NOT EXISTS contacts_fullname_unique ON contacts (lower(full_name));
```

### 3. Check real error in Vercel logs

Vercel → Project → **Deployments** → latest → **Functions** / **Logs**  
Look for `POST /api/submit error:` — the message tells you exactly what failed.

After redeploying the fixed API, the JSON error body also returns a clear message (missing env, missing table, bad connection).

---

## API routes

| Method | Path | Purpose |
|--------|------|---------|
| POST | `/api/submit` | Register contact (duplicate check) |
| GET | `/api/admin` | List contacts |
| PUT | `/api/admin` | Update contact (`{ id, full_name, whatsapp }`) |

## Local

```bash
npm install
cp .env.example .env   # set DATABASE_URL
npx vercel dev
```

## Admin

`/admin` · default password `l100admin` (change in `src/pages/Admin.jsx`)
