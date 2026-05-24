# Wohnung Admin OS V10

Sistema automático de búsqueda de vivienda. Lee alertas por email de los 5 grandes portales alemanes, las puntúa, las sincroniza entre dispositivos y opcionalmente te envía notificaciones a Telegram. Cero costos recurrentes.

## Arquitectura

```
[ Portales: IS24 / Immowelt / Kleinanzeigen / WG-Gesucht / Immonet ]
                       │ (alertas por email)
                       ▼
          [ Gmail dedicado: solo para esto ]
                       │ (IMAP, cada 15 min)
                       ▼
              [ GitHub Actions Worker ]
                       │ (parse + score + dedup)
                       ▼
                  [ Supabase ]
                       │ (realtime sync)
                       ▼
   [ Móvil / Tablet / PC — Frontend en Vercel ]
                       │ (opcional)
                       ▼
                  [ Telegram Bot ]
```

## Componentes

- **Frontend** (`frontend/`): React + Vite. Login por magic link. Setup wizard. Pipeline con drag-and-drop conceptual. PWA instalable. Despliega en Vercel.
- **Worker** (`worker/`): Node.js. Conecta por IMAP al Gmail dedicado cada 15 min, parsea emails de los 5 portales, escribe en Supabase con scoring y dedup por fingerprint.
- **GitHub Actions** (`.github/workflows/`): Cron que ejecuta el worker.
- **Supabase** (`supabase/schema.sql`): Postgres con RLS, realtime, triggers automáticos.

## Empezar

Lee [`SETUP_PASO_A_PASO.md`](./SETUP_PASO_A_PASO.md). Tiempo total ~40 min, costo total 0 €/año.

Orden de lectura recomendado:
1. `SETUP_PASO_A_PASO.md` ← empieza aquí
2. `SUPABASE_SETUP.md` (detalles extra del SQL si los necesitas)
3. `DEPLOYMENT.md` (otras opciones de despliegue)

## Añadir un portal nuevo

Solo dos archivos:
- `frontend/src/portals/<id>.js` — metadata + URL builder
- `worker/portals/<id>.js` — parser de email

Y los registras en `frontend/src/portals/index.js` y `worker/portals/index.js`.

El UI los detecta automáticamente.

## Modo demo

Si no configuras Supabase, la app arranca con datos de muestra y localStorage. Útil para probar la UI sin comprometerte. Pierdes sync entre dispositivos.

## Coste

Free tier de Supabase + Vercel + GitHub Actions (público) + Gmail = 0 €/año indefinido.
# OS-LAB-WOHNUNG
