# Volá!

Plataforma de delivery para comercios en Centroamérica.

Token de propiedad: LEARN-CAP-8C8378DA
App: https://vola-omega.vercel.app

- Presentación del producto: https://vola-omega.vercel.app/presentacion.html
- Manual de usuario por rol: [docs/manual.md](docs/manual.md)
- Recorrido guiado de la demo: [docs/demo.md](docs/demo.md)

## Problema

Muchos comercios coordinan sus entregas por WhatsApp y llamadas. No saben por dónde va cada pedido, suele haber conflicto por cobros hechos en efectivo y registro de todo en hojas de excel o cuadernos.

## Segmento

Comercios en Centroamérica que hacen entregas.

## Propuesta de valor

Un panel web donde el comercio ve sus pedidos y motoristas, y una app para que el motorista reciba y entregue los pedidos. Con trazabilidad de todas las órdenes y todos los cobros en efectivo hechos.

## Stack

- pnpm workspaces: un solo repo para la API, la web y la app, con tipos compartidos.
- NestJS: la API se organiza en un módulo por dominio y es fácil de mantener.
- PostgreSQL y Drizzle: los datos son relacionales y Drizzle da tipos y migraciones en SQL.
- Next.js y shadcn/ui: panel web para comercios y superadmins con componentes ya hechos y accesibles.
- React Native con Expo: una sola app para Android e iOS para los motoristas.
- Zod en packages/shared: las validaciones se escriben una vez y las usan todas las apps.
- Sesiones guardadas en la base de datos: puedo quitarle el acceso a un usuario al momento.
- Railway: base de datos y API en el mismo lugar.

## Estructura

- `apps/api`: API en NestJS. Toda la lógica, los permisos y el acceso a la base.
- `apps/web`: panel web en Next.js para comercios y para Volá!, y la página pública de seguimiento.
- `apps/drivers-mobile`: app de motoristas en React Native con Expo.
- `packages/shared`: tipos, enums, esquemas Zod y reglas de permisos que usan las tres apps.
- `docs`: documentación técnica, manual de usuario y bitácora semanal.

## Definición de Hecho

Una historia está hecha cuando:

- Cumple todos sus criterios de aceptación.
- Compila sin errores y pasa el lint.
- Está desplegada en producción.

## Correr en local

```sh
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm --filter ./apps/api db:migrate
pnpm --filter ./apps/api db:create-superadmin --name "Nombre" --email correo@ejemplo.com --phone "+504..." --password "..."
pnpm dev
```

Para llenar una base de desarrollo vacía con datos ficticios: `pnpm --filter ./apps/api db:seed`.

La app de motoristas se corre aparte; los pasos están en [apps/drivers-mobile/README.md](apps/drivers-mobile/README.md).

Las pruebas y cómo correrlas están en [docs/pruebas.md](docs/pruebas.md).

## Variables de entorno

Cada app trae un `.env.example`. Nunca subas los valores al repo.

API (`apps/api/.env` en local, variables del servicio en Railway):

- `DATABASE_URL`: conexión a PostgreSQL.
- `PORT`: puerto de la API. En local es 8000; Railway lo pone solo.
- `GOOGLE_MAPS_SERVER_API_KEY`: Routes API de Google, para la distancia por calle.
- `S3_BUCKET`, `S3_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`: bucket privado de los documentos de las solicitudes de cuenta.
- `RESEND_API_KEY`, `EMAIL_FROM`: correos al aprobar o rechazar una solicitud de cuenta.
- `WEB_URL`: dirección de la web, para los enlaces de los correos.
- `SENTRY_DSN`, `SENTRY_ENVIRONMENT`: monitoreo de errores. Sin DSN, Sentry queda apagado.

Web (`apps/web/.env.local` en local, variables del proyecto en Vercel):

- `API_URL`: dirección de la API.
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`: mapas y búsqueda de direcciones en el navegador.
- `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_ENVIRONMENT`, `SENTRY_AUTH_TOKEN`: monitoreo de errores y subida de source maps.

App de motoristas (`apps/drivers-mobile/.env.local`):

- `EXPO_PUBLIC_API_URL`: dirección de la API.

GitHub Actions (secrets del repo, para el respaldo diario):

- `PRODUCTION_DATABASE_URL`, `BACKUP_AWS_ACCESS_KEY_ID`, `BACKUP_AWS_SECRET_ACCESS_KEY`.

## Publicar

Cada push a `main` publica la API y la web. El CI (`.github/workflows/ci.yml`) corre en cada pull request y tiene que pasar antes de mezclar.

- **API**: Railway construye el `Dockerfile` de la raíz y la reinicia.
- **Web**: Vercel construye `apps/web`.
- **Migraciones**: no corren solas. Antes de mezclar un cambio con migración, aplicala en la base de pruebas y después en la de producción con `pnpm --filter ./apps/api db:migrate`, apuntando `DATABASE_URL` a cada una.
- **App de motoristas**: se compila con `npx expo run:ios` o `npx expo run:android` desde `apps/drivers-mobile`, con `EXPO_PUBLIC_API_URL` apuntando a la API de producción. Todavía no está en las tiendas.
- **Cuentas de demostración**: `pnpm --filter ./apps/api db:create-demo-accounts --password "..."` crea una cuenta por rol con datos ficticios. La contraseña se pasa al correr el script y no se guarda en el repo.

## Documentación técnica

- [Visión](docs/vision.md) y [plan](docs/plan.md)
- [Mapa de historias](docs/mapa-historias.md)
- [Arquitectura](docs/arquitectura.md)
- [Modelo de datos](docs/modelo-datos.md) y [exportación del esquema](docs/db-export.json)
- [Permisos](docs/permisos.md)
- [Decisiones](docs/decisiones)
- [Pruebas](docs/pruebas.md) y [pruebas con usuarios](docs/pruebas-usuarios.md)
- [Seguridad](docs/seguridad.md)
- [Operación](docs/operacion.md)
- [Bitácora semanal](docs/bitacora)
