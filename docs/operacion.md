# Operación

## Métricas de rendimiento

Medidas con Lighthouse 12.8 en modo teléfono (red y CPU limitadas). En local, cada número es la mediana de 3 corridas.

### Antes: producción, 10 de diciembre de 2026

`https://vola-omega.vercel.app/login`, versión de `main` antes de la semana 9.

| Rendimiento | Accesibilidad | Buenas prácticas | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 99 | 100 | 100 | 92 | 1.0 s | 2.3 s | 20 ms | 0 |

SEO no llegaba a 100 porque no había `robots.txt`: la dirección redirigía al login.

### Después: producción, 10 de diciembre de 2026

La misma página, ya con la semana 9 publicada. Mediana de 3 corridas.

| Rendimiento | Accesibilidad | Buenas prácticas | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 100 | 100 | 100 | 100 | 1.0 s | 1.8 s | 12 ms | 0 |

`/api/health` en producción responde en 0.26 s.

### Antes y después en la misma computadora

Build de producción (`next build` y `next start`) de `main` y de la rama de la semana 9, con la misma API y la misma base local.

| Página | Versión | Rendimiento | Accesibilidad | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/login` | Antes | 96 | 100 | 92 | 1.1 s | 2.8 s | 16 ms | 0 |
| `/login` | Después | 95 | 100 | 100 | 1.1 s | 2.9 s | 14 ms | 0 |
| `/` (inicio del panel) | Antes | 94 | 100 | 92 | 1.2 s | 3.1 s | 18 ms | 0 |
| `/` (inicio del panel) | Después | 94 | 100 | 100 | 1.2 s | 3.0 s | 17 ms | 0 |

Accesibilidad de las pantallas con pestañas de sección (`/ordenes`, `/solicitudes`, `/liquidaciones`): 91 antes, 100 después. Las pestañas eran pestañas de Radix que apuntaban a paneles que no existen y las inactivas tenían contraste 4.17:1. Ahora son enlaces de navegación con `aria-current` y texto `tinta-suave` (5.2:1).

El rendimiento queda igual: la semana sumó el service worker, el manifest y la imagen de Open Graph sin agregar peso a la carga inicial. El service worker guarda los archivos de `/_next/static` y el logo, así que una segunda visita los saca de la caché.

## Los 4 pilares de operación

### 1. Registros (logs)

- La API escribe una línea por request con método, ruta, estado, duración y quién la hizo, solo con ids: `GET /orders 200 12ms user=1 organization=1`. Sin nombre, email ni teléfono, y sin query string ni cuerpo, porque pueden traer datos personales o contraseñas. Railway le pone la fecha a cada línea. Los 4xx salen como aviso y los 5xx como error. Código: `apps/api/src/common/request-logger.ts`.
- Los errores no controlados de la API los escribe Nest con su stack. Los de la web quedan en los logs de Vercel.
- Los eventos importantes (crear, asignar, cancelar y completar órdenes, liquidar efectivo, facturar, aprobar cuentas, iniciar sesión) quedan en la bitácora de auditoría, en la base, con usuario, organización, fecha, resultado y el antes y después. Código: `apps/api/src/audit-logs/audit-log.interceptor.ts`.

### 2. Monitoreo de errores

- Sentry agrupa los errores de producción en dos proyectos, `vola-server` (API) y `vola-frontend` (web), y manda un correo cuando aparece uno nuevo o cuando uno vuelve a pasar después de resuelto.
- API: los errores inesperados (500) llegan a Sentry; los 4xx son respuestas esperadas y no se reportan. Cada error lleva el id del usuario (lo pone `AuthGuard`) y el commit del deploy. Código: `apps/api/src/instrument.ts` y `SentryGlobalFilter` en `apps/api/src/app.module.ts`.
- Web: errores del servidor de Next (`apps/web/instrumentation.ts`) y del navegador de quien usa el panel (`apps/web/instrumentation-client.ts`, `apps/web/app/global-error.tsx` y `apps/web/app/(dashboard)/error.tsx`). En el build de Vercel se suben los source maps, así los errores del navegador muestran el código real (`apps/web/next.config.ts`).
- También manda tiempos (tracing) del 10 % de los requests en producción y del 100 % en local, y las líneas del log de la API como Sentry Logs.
- No se mandan la IP, las cookies, los cuerpos de los requests, los query strings, los datos de las consultas a la base ni las variables locales: traen nombres, teléfonos y direcciones de clientes. Del usuario solo va el id.
- Sin DSN (en las pruebas y en el CI) Sentry queda apagado. En producción se configura con `SENTRY_DSN` y `SENTRY_ENVIRONMENT=production` en Railway, y `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_ENVIRONMENT=production` y `SENTRY_AUTH_TOKEN` en Vercel.
- Prueba del 10 de diciembre de 2026: un error lanzado a propósito desde la API, otro desde el servidor de la web y otro desde el navegador llegaron a Sentry (`VOLA-SERVER-1`, `VOLA-FRONTEND-1` y `VOLA-FRONTEND-2`).

### 3. Disponibilidad

- UptimeRobot visita `https://vola-omega.vercel.app/api/health` cada 5 minutos y manda un correo si no responde 200 o tarda más de lo normal.
- `/api/health` (`apps/web/app/api/health/route.ts`) llama al `/health` de la API (`apps/api/src/health/health.controller.ts`), que hace `select 1` en la base. Si responde ok, están arriba la web, la API y la base.

### 4. Respaldos con restauración probada

- `.github/workflows/backup.yml` corre todos los días a las 2:00 de la región:
  1. Saca un respaldo completo de la base de producción con `pg_dump` (`apps/api/scripts/backup-database.sh`).
  2. Lo sube al bucket `vola-project-backups`, en `database/`.
  3. Copia los documentos de las solicitudes de cuenta del bucket `vola-project` a `vola-project-backups`, en `files/`, sin borrar los que ya no estén en el original.
- `vola-project-backups` está fuera del sistema principal: en AWS (la base está en Railway) y en otra región (us-west-2; los documentos están en us-east-2). Es privado, cifrado (AES-256) y borra solo los respaldos de la base con más de 30 días.
- Si el workflow falla, GitHub manda un correo.
- `pnpm --filter ./apps/api db:restore-test <respaldo>` carga un respaldo en un PostgreSQL nuevo dentro de Docker y compara las filas de cada tabla con la base original (`apps/api/scripts/restore-test.sh`).

## Restauración de prueba

| Fecha | Base | Respaldo | Tiempo | Resultado |
| --- | --- | --- | --- | --- |
| 10 de diciembre de 2026, 19:45 | Producción (Railway) | `vola-20261210-194515.dump`, 192 KB | Menos de 1 s | OK: las 29 tablas del esquema `public` tienen las mismas filas que producción (408 órdenes, 1632 cambios de estado, 819 productos, 6 usuarios). |

Cómo se hizo:

1. `DATABASE_URL=<producción> pnpm --filter ./apps/api db:backup`
2. `DATABASE_URL=<producción> pnpm --filter ./apps/api db:restore-test backups/vola-20261210-194515.dump`

El mismo respaldo sirvió de respaldo previo a la migración `20261211012434_driver_notifications`, que se aplicó después en pruebas y en producción.
