# Despliegue alternativo

La opción recomendada (Vercel) está cubierta en `SETUP_PASO_A_PASO.md` paso 4. Si quieres alternativas:

## Netlify

1. [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import from Git**
2. Base directory: `frontend`
3. Build command: `npm run build`
4. Publish directory: `frontend/dist`
5. Env vars (3): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SECRETS_PEPPER`

## Cloudflare Pages

1. [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**
2. Root: `frontend`
3. Build command: `npm run build`
4. Output: `dist`
5. Mismas env vars en **Settings → Environment variables**

## Dominio propio

Cualquiera de las tres soporta dominio personalizado. Después de añadir el dominio:
- Vuelve a Supabase → **Authentication → URL Configuration**
- Añade el dominio nuevo a `Site URL` y `Redirect URLs`

## Worker en otra plataforma (alternativa a GitHub Actions)

Si por algo no quieres usar GitHub Actions, el worker es Node.js puro. Puedes correrlo en:

- **Fly.io** machine con cron (necesita tarjeta para verificación pero free tier real)
- **Render** background worker con cron job
- **Tu propia Raspberry Pi** o servidor home con cron del sistema

Variables de entorno requeridas en cualquier caso:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SECRETS_PEPPER`

Comando: `cd worker && npm install --omit=dev && node index.js`
