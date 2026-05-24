# Setup paso a paso — Wohnung Admin OS V10

Sigue esto en orden. Tiempo total: ~40 minutos. Costo total: 0 €/año.

---

## Fase 1 — Cuenta de Gmail dedicada (~5 min)

1. Abre [accounts.google.com/signup](https://accounts.google.com/signup) en una pestaña nueva.
2. Crea una cuenta con un nombre claro tipo `miwohnung.alzenau.2026@gmail.com` (no usa tu correo personal).
3. Verifica con tu número de móvil cuando te lo pida (Google lo exige).
4. Una vez dentro, ve a [myaccount.google.com/security](https://myaccount.google.com/security).
5. Activa **Verificación en dos pasos** (2-Step Verification). Es obligatorio para el siguiente paso.
6. Ahora ve a [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords).
7. Si no aparece la página: vuelve a Security y verifica que 2-Step Verification está realmente activado (no solo "configurado").
8. En "App name" escribe `Wohnung OS` y pulsa **Create**.
9. Te muestra una contraseña de 16 caracteres separada en 4 grupos. **Cópiala entera SIN los espacios** y guárdala provisionalmente en un sitio seguro. La vas a necesitar dos veces más adelante. Solo se muestra una vez.

---

## Fase 2 — Supabase (~10 min)

1. Ve a [supabase.com](https://supabase.com) → Sign in (con GitHub o Google).
2. **New project**:
   - Name: `wohnung-admin-os`
   - Database password: cualquier contraseña fuerte. Guárdala.
   - Region: `Frankfurt (eu-central-1)`
   - Pricing: **Free**
3. Espera ~2 min a que se aprovisione.
4. Panel izquierdo → **SQL Editor** → **New query**.
5. Abre el archivo `supabase/schema.sql` de este proyecto. Copia TODO su contenido. Pégalo en el editor. Pulsa **Run**.
6. Debe decir "Success. No rows returned".
7. Panel izquierdo → **Authentication** → **Providers** → **Email**: verifica que está ON. Pon "Confirm email" en **OFF** mientras pruebas. (En producción lo activas luego.)
8. **Project Settings** (icono ⚙️) → **API**. Copia estos tres valores:
   - **Project URL** → te servirá como `SUPABASE_URL`
   - **anon public** key → te servirá como `VITE_SUPABASE_ANON_KEY`
   - **service_role** key (cuidado, es secreta) → te servirá como `SUPABASE_SERVICE_ROLE_KEY`

> ⚠ La `service_role` key tiene acceso total a tu DB. NO la pongas en el frontend ni en código público. Solo en GitHub Secrets.

---

## Fase 3 — GitHub (~10 min)

1. Si no tienes cuenta, regístrate en [github.com](https://github.com).
2. Crea un repositorio nuevo, **público**, llamado `wohnung-admin-os` (o como quieras).
   > Lo hacemos público para tener minutos de GitHub Actions ilimitados gratis. No hay secretos en el código — están en GitHub Secrets, separados.
3. En tu máquina, navega al directorio descomprimido de este proyecto y súbelo:
   ```bash
   cd wohnung-admin-os-v10
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/wohnung-admin-os.git
   git push -u origin main
   ```
4. En GitHub, ve a tu repo → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. Añade estos tres:
   - `SUPABASE_URL` → el valor de Supabase del paso 2.8
   - `SUPABASE_SERVICE_ROLE_KEY` → el valor de Supabase del paso 2.8
   - `SECRETS_PEPPER` → una frase aleatoria larga, p.ej. `wohnung-mz9k-2vBxQ-7rL5pT-aaPyR8nE` (créala tú, único, anota)
5. Tu repo → **Actions**. Si dice "Workflows aren't being run on this repository", pulsa **I understand my workflows, go ahead and enable them**.
6. Click en **Email Worker** (en la sidebar de Actions) → **Run workflow** para probar que arranca. Verás un check verde si todo conectó. Si falla, click en el run → revisa logs.

---

## Fase 4 — Vercel para el frontend (~5 min)

1. [vercel.com](https://vercel.com) → Sign in con GitHub.
2. **Add new project** → importa tu repo `wohnung-admin-os`.
3. **Root directory**: pon `frontend`.
4. **Framework Preset**: lo detecta como Vite.
5. **Environment Variables**, añade tres:
   - `VITE_SUPABASE_URL` → el mismo URL de Supabase
   - `VITE_SUPABASE_ANON_KEY` → la anon key
   - `VITE_SECRETS_PEPPER` → **EXACTAMENTE el mismo valor** que pusiste en GitHub Secrets como `SECRETS_PEPPER`. Es crítico que coincidan, si no las app passwords cifradas en el frontend no se podrán descifrar en el worker.
6. **Deploy**.
7. Tras 1-2 min te da una URL tipo `https://wohnung-admin-os-abc.vercel.app`. Esa es tu app.
8. Vuelve a Supabase → **Authentication** → **URL Configuration**:
   - **Site URL**: pega la URL de Vercel
   - **Redirect URLs**: pega `https://tu-url.vercel.app/**`

---

## Fase 5 — Primera entrada y configuración dentro del app (~5 min)

1. Abre la URL de Vercel.
2. Login con tu email personal (NO el dedicado de Wohnung — ese es solo para los emails de los portales, no para entrar al app).
3. Te llega un magic link. Click. Estás dentro.
4. En el header verás el ⚙ (engranaje). Click → se abre el asistente.
5. Avanza por los pasos. Cuando llegues al de **"Conectar email"**:
   - Email: el Gmail dedicado que creaste en la Fase 1
   - App password: los 16 caracteres del paso 1.9 (sin espacios)
   - Guardar
6. Sigue al paso **"Configurar portales"**. Para cada uno:
   - Pulsa **Abrir ↗**. Se abre el portal con tus filtros pre-rellenos.
   - **Logueate con el Gmail dedicado**. Si no tienes cuenta en ese portal, regístrate ahí con ese Gmail. Es un email por portal — tres registros, ~2 min cada uno.
   - En la página de resultados, busca el botón "Suche speichern" / "Suchagent" / "Suche speichern" / "Filter speichern" según portal.
   - Activa las alertas por email (frecuencia: lo más rápido posible — "sofort" o "alle X Stunden", según portal).
   - Vuelve al app, marca **✓ Configurado**.
7. Paso **Telegram**: si lo configuraste (Fase 6, abajo) introduces token + chat ID. Si no, salta.
8. Final → Cerrar wizard.

---

## Fase 6 (OPCIONAL) — Bot de Telegram (~5 min)

Si quieres notificación push al móvil cuando aparezca una oferta con score alto:

1. Instala Telegram en el móvil si no lo tienes.
2. En Telegram, busca y abre **@BotFather**.
3. Envíale `/newbot`.
4. Te pide nombre del bot (ej: "Mi Wohnung Hunter"). Lo eliges tú.
5. Te pide username único (ej: "wohnung_alzenau_bot" — tiene que acabar en `_bot`).
6. Te da un **token** tipo `7245682123:AAF1abc_DEF_xyz123...`. Cópialo.
7. Busca tu propio bot por el username, ábrelo, pulsa **Start**.
8. Para obtener tu chat ID, abre en el navegador (reemplazando TOKEN):
   ```
   https://api.telegram.org/botTOKEN/getUpdates
   ```
9. Verás un JSON. Busca `"chat":{"id":NUMERO,...`. Ese número (ej: `123456789`) es tu chat ID.
10. En el app, abre el wizard → paso Telegram → pega token y chat ID, score mínimo (recomendado: 80).
11. Listo. Cuando llegue una oferta con score ≥ 80 te llega notificación.

---

## Verificar que todo funciona

- En GitHub → Actions → debe ejecutarse cada 15 min. Estado verde.
- En Supabase → Table editor → `email_accounts`: debe haber tu fila, status `connected` después del primer run.
- En el app → header → verás "Sistema ✓ Activo" si email + portales + (opcional) telegram están OK.
- Cuando un portal envíe la primera alerta, en ~15 min verás listings en el app, sincronizados en todos tus dispositivos.

---

## Si algo va mal

**El worker falla con auth error:**
- 99% es que la app password caducó o está mal. Genera una nueva en Google (paso 1.6-1.9) y vuelve a guardarla en el wizard del app.

**Las app passwords cifradas no se descifran en el worker:**
- `SECRETS_PEPPER` no coincide entre Vercel (`VITE_SECRETS_PEPPER`) y GitHub Secrets (`SECRETS_PEPPER`). Tienen que ser idénticos. Si los cambias, hay que volver a guardar la app password desde el wizard porque el cifrado anterior ya no se puede leer.

**No llegan listings:**
- Verifica en Gmail que los portales realmente están enviando alertas a la dirección dedicada.
- Mira los logs en GitHub Actions → último run.
- En Supabase → Table editor → `email_parse_errors`: si hay filas, el formato del email cambió.

**Quiero ir más rápido que cada 15 min:**
- Edita `.github/workflows/email-worker.yml`, línea `cron: '*/15 * * * *'`. El mínimo fiable es `*/5` (cada 5 min). No bajes más.

---

## Instalar la app en el móvil

Una vez la URL de Vercel funcione:
- iPhone (Safari): abre la URL → botón compartir → "Añadir a la pantalla de inicio"
- Android (Chrome): abre → menú ⋮ → "Instalar app"
- Desktop (Chrome/Edge): icono de instalación en la barra de direcciones

Queda como app nativa, sin barras del navegador.

---

## Costo recurrente

- Supabase Free: 0 €. Soporta hasta 500 MB DB. Te sobra.
- Vercel Hobby: 0 €. Más que suficiente para uso personal.
- Gmail: 0 €.
- GitHub público + Actions: 0 €. Minutos ilimitados en repos públicos.
- Telegram Bot: 0 €.

**Total: 0 €/año, indefinido.**
