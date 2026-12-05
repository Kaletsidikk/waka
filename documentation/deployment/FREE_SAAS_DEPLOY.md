# EOTC Digital Education Platform — Zero-Cost SaaS Deployment Guide

All services below are **free with no credit card required**.

## 1. Database (Neon — Already Provisioned)
- Copy your `DATABASE_URL` from Neon.
- Run `npm run db:push` and `npm run db:seed` against production.
- **Important:** Immediately sign in as `admin@eotc-school.org` (`ChangeMeNow123!`) and change the Super Admin password.

## 2. Backend API (Render — `render.yaml` included)
1. Push this repository to GitHub.
2. In **Render**, click **New → Blueprint** and select the repo (`render.yaml` configures the Docker build automatically).
3. Set environment variables in Render:
   - `DATABASE_URL`: Neon connection string
   - `FRONTEND_URL`: Your Vercel URL (e.g. `https://eotc-school.vercel.app`)
   - `COOKIE_SECURE`: `true`
   - `JAAS_APP_ID`, `JAAS_API_KEY_ID`, `JAAS_PRIVATE_KEY`: from 8x8 JaaS
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`: from Supabase Storage (create a **private** bucket named `eotc-private`)
4. **Keep-Alive Pinger:** On [cron-job.org](https://cron-job.org), create a free cron job hitting `https://<your-render-app>.onrender.com/api/health` every **10 minutes** so Render never sleeps during school hours.

## 3. Frontend (Vercel)
1. Import the GitHub repository in **Vercel**.
2. Set **Root Directory** to `apps/web`.
3. Set environment variable:
   - `NEXT_PUBLIC_API_URL`: `https://<your-render-app>.onrender.com/api`
4. Deploy.
