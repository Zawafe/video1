# Farwaz Stores Admin

Separate React + TypeScript admin dashboard for Farwaz Stores.

Includes login, dashboard, products, add/edit products, categories, orders, customers, analytics, settings and profile pages.

## Run
npm install
npm run dev

## Supabase
Install `@supabase/supabase-js`, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then replace the demo data with Supabase queries. Use Supabase Auth and RLS. Never expose a service-role key in this frontend.
