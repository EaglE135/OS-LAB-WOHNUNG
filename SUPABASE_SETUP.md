# Detalles del SQL de Supabase

> **Si estás empezando**, lee primero `SETUP_PASO_A_PASO.md`. Este archivo es solo la referencia del esquema.

## Tablas creadas

- **listings** — ofertas inmobiliarias por usuario, con score, fingerprint, status workflow (NEW/REVIEW/SHORTLIST/CONTACTED/VIEWING/NEGOTIATION/REJECTED).
- **user_preferences** — filtros del usuario (ciudad, radio, precio, m², habitaciones). Se crea automáticamente al registrarse via trigger.
- **email_accounts** — credenciales IMAP del Gmail dedicado, encriptadas (xor + base64 con SECRETS_PEPPER compartida).
- **portal_configurations** — estado de cada portal por usuario (configurado / cuándo / última oferta).
- **telegram_settings** — bot token cifrado + chat id + score mínimo para notificar.
- **email_parse_errors** — log de emails que no se pudieron parsear, para diagnóstico.

## Seguridad

- **RLS activado en todas las tablas**: cada usuario solo lee/escribe sus propios datos.
- **El worker usa `service_role`** para poder leer credenciales encriptadas de todos los usuarios. Vive solo en GitHub Secrets, nunca en el código.
- **Las contraseñas IMAP están encriptadas en reposo** con XOR + base64 con un pepper compartido. La protección principal es RLS — esto solo evita lectura accidental.

## Realtime

Activado para `listings`, `user_preferences`, `email_accounts` y `portal_configurations`. Cuando el worker mete una oferta nueva, te aparece en el app sin recargar.

## Limpieza automática

La función `cleanup_old_listings()` borra listings con status REJECTED y > 60 días. No corre sola — puedes invocarla manualmente desde SQL editor o programarla con pg_cron (extensión disponible en Supabase, no incluida por defecto).

## Re-ejecutar el SQL

Es idempotente. Puedes correrlo varias veces sin problema — usa `create table if not exists`, `drop trigger if exists … create trigger`, `on conflict do nothing`, etc.
