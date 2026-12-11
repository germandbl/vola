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

### 1. Monitoreo

- `GET /health` en la API: hace `select 1` en la base y responde `{"status":"ok","database":"ok",...}`, o 503 si la base no contesta. Código: `apps/api/src/health/health.controller.ts`.
- `GET /api/health` en la web: llama al `/health` de la API con un límite de 3 segundos y responde si están arriba la web, la API y la base. Código: `apps/web/app/api/health/route.ts`.
- `.github/workflows/monitor.yml` revisa `https://vola-omega.vercel.app/api/health` y `/login` cada 15 minutos. Falla si alguna tarda más de 4 segundos o no responde 200.

### 2. Logs

- La API escribe una línea por request con método, ruta, estado y duración (`GET /orders 200 34ms`). Los 4xx salen como aviso y los 5xx como error, para filtrarlos en Railway. No se escribe el query string ni el cuerpo, porque pueden traer teléfonos o contraseñas. Código: `apps/api/src/common/request-logger.ts`.
- Los errores no controlados de la API los escribe Nest con su stack. Los de la web quedan en los logs de Vercel.
- La bitácora de auditoría (semana 8) guarda quién hizo cada acción sensible, en la base y no en los logs.

### 3. Alertas

- Si el monitor falla, GitHub manda un correo a quien editó `monitor.yml` por última vez.
- Si falla el CI de un push o un PR, GitHub avisa por correo.
- Vercel y Railway mandan un correo cuando falla un deploy (viene activado por defecto).

### 4. Respaldos

- `pnpm --filter ./apps/api db:backup` saca un respaldo completo (`pg_dump` en formato custom) de la base de `DATABASE_URL` a `apps/api/backups/`. Esa carpeta está en `.gitignore` porque los respaldos tienen datos personales. Código: `apps/api/scripts/backup-database.sh`.
- `pnpm --filter ./apps/api db:restore-test <respaldo>` carga el respaldo en un PostgreSQL nuevo dentro de Docker, compara las filas de cada tabla con la base original y borra el contenedor. Código: `apps/api/scripts/restore-test.sh`.
- Se saca un respaldo de producción antes de aplicar cada migración.

## Restauración de prueba

| Fecha | Base | Respaldo | Tiempo | Resultado |
| --- | --- | --- | --- | --- |
| 10 de diciembre de 2026, 19:45 | Producción (Railway) | `vola-20261210-194515.dump`, 192 KB | Menos de 1 s | OK: las 29 tablas del esquema `public` tienen las mismas filas que producción (408 órdenes, 1632 cambios de estado, 819 productos, 6 usuarios). |

Cómo se hizo:

1. `DATABASE_URL=<producción> pnpm --filter ./apps/api db:backup`
2. `DATABASE_URL=<producción> pnpm --filter ./apps/api db:restore-test backups/vola-20261210-194515.dump`

El mismo respaldo sirvió de respaldo previo a la migración `20261211012434_driver_notifications`, que se aplicó después en pruebas y en producción.
