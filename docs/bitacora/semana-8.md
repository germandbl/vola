# Semana 8

## Qué hice

- Moví los documentos de las solicitudes de cuenta a un bucket privado de S3, uno por ambiente (PR #100).
- Los motoristas de Volá! tienen su país y solo atienden comercios de ese país (PR #101 y #102).
- Búsqueda y filtros en el servidor para las listas del panel, paginación en todas y filtrado mientras se escribe (PR #103 a #107).
- Revisé la app contra las 5 amenazas y escribí `docs/seguridad.md` con lo encontrado y lo corregido.
- Correcciones de seguridad (PR #108):
  - Dependencias: de 1 vulnerabilidad crítica y 13 altas a 0 críticas y 1 alta que solo corre en desarrollo.
  - La API revisa el contenido real de los documentos subidos, no solo el tipo que manda el navegador.
  - Después de 5 inicios de sesión fallidos con el mismo email, la API bloquea ese email 15 minutos.
  - Cabeceras de seguridad en la web y en la API.
- Bitácora de auditoría (PR #109): la API registra cada acción sensible con quién, qué, cuándo y si el servidor la permitió. Se ve en el panel en "Auditoría".
- Política de privacidad en `/privacidad` y token de propiedad en una etiqueta `meta` y en `/verificacion.txt` (PR #110).
- Script `pnpm --filter ./apps/api db:export` con la consulta en `apps/api/db-export.sql`, que genera `docs/db-export.json` desde la base de producción.
- Apliqué la migración de la bitácora en la base de pruebas y en la de producción antes de mezclar el PR.
- Publiqué el release `semana-8`.

## Por qué

La semana pedía seguridad. Volá! maneja contraseñas, documentos de identidad y el efectivo de los comercios, así que lo más importante era que nadie pueda ver ni tocar datos de otro y que quede registro de quién hizo cada cosa. La bitácora de auditoría estaba en el plan para la semana 9 y la adelanté porque la pedía esta entrega.

## Qué decidí y por qué

- La bitácora se llena con un interceptor global y una lista de acciones en `packages/shared`, en vez de agregar una línea en cada service. Así una ruta nueva no se olvida de registrar y el cambio tocó pocos archivos.
- Se registran también los intentos rechazados (403 y 429) y los inicios de sesión fallidos, porque son los que muestran un abuso. La ubicación del motorista no, porque llega cada pocos segundos.
- La bitácora la ven el superadmin y los administradores de Volá! completa, y el administrador de un comercio solo la de su organización.
- El límite de inicios de sesión cuenta por email y no por IP, porque la web llama a la API desde Vercel y todas las IP serían la misma. Vive en memoria porque la API corre en una sola instancia.
- Para las dependencias fijé versiones parcheadas sin saltar de versión mayor. `pnpm audit --fix` proponía saltos que podían romper Expo y el CLI de Nest.
- En `docs/db-export.json` no va la tabla de sesiones porque es del inicio de sesión. No usamos políticas por fila: los permisos se revisan en el servidor, en `packages/shared/src/organization-access.ts`.

## Qué le pedí a la IA

- Ayuda para cumplir la entrega de la semana: la revisión de seguridad, las correcciones, la bitácora de auditoría, la política de privacidad, el token, el export del modelo de datos, los PRs, el release y esta bitácora.
- Le pasé la lista de las 5 amenazas del curso y el formato de `db-export.json` del módulo 3.
- Le di permiso para aplicar la migración y generar el export desde producción, y el correo de contacto para la política de privacidad.

## Qué acepté, cambié o descarté

Acepté las correcciones, la bitácora con un interceptor y la política de privacidad.

Cambié las versiones que proponía `pnpm audit --fix` por versiones sin saltos de versión mayor.

Descarté por ahora: una CSP estricta para scripts (Next y Google Maps cargan código en línea), limitar las solicitudes de cuenta por persona y actualizar el CLI de Expo para quitar la vulnerabilidad alta que queda.

## Qué aprendí

- El tipo de archivo que manda el navegador lo decide quien sube el archivo; hay que revisar el contenido.
- Muchas vulnerabilidades de `pnpm audit` vienen de herramientas de desarrollo que nunca llegan a producción, pero igual hay que actualizarlas.
- Un interceptor de Nest ve la ruta tal como se declaró (`/orders/:orderId/cancel`), lo que sirve para registrar acciones sin tocar cada controller.
