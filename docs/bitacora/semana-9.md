# Semana 9

## Qué hice

- Endpoint de salud: `GET /health` en la API revisa la base de datos y `GET /api/health` en la web revisa la web, la API y la base con una sola dirección.
- Lo básico para compartir y encontrar la app: `robots.txt`, descripción, Open Graph con imagen y una página 404 propia. Antes, cualquier dirección que no existía mandaba al login; ahora el proxy solo protege las rutas del panel.
- El panel se puede instalar como PWA: manifest, íconos (también el maskable de Android y el de iOS), metadatos de iOS y un service worker que guarda los archivos estáticos y muestra una página "No hay conexión" cuando no hay internet.
- Avisos al motorista (PR #115): cuando le asignan, le reasignan o le liberan una orden, la API guarda un aviso en la tabla nueva `notifications` y la app de motoristas lo muestra arriba de la lista con vibración. El motorista lo marca como leído con "Entendido".
- Panel con métrica clave y embudo: la tasa de entrega del mes (de cada 100 órdenes creadas, cuántas llegaron al cliente) y el embudo creadas → con motorista → recogidas en sucursal → entregadas. Los reportes con exportación a Excel ya estaban desde la semana 8.
- Los 5 principios de experiencia: la web ya confirmaba todo lo irreversible, mostraba la carga en los formularios y dejaba ver el estado de una solicitud por enlace, sin recordar el código. En la app de motoristas, "Marcar entregada" se hacía con un toque; ahora pide confirmar y, si es en efectivo, recuerda el monto a cobrar.
- Accesibilidad: pasé Lighthouse por las pantallas principales. Las pestañas de sección (órdenes, solicitudes, liquidaciones) eran pestañas de Radix sin paneles y con poco contraste; ahora son enlaces de navegación con `aria-current`. Arreglé una lista de definiciones mal armada en los totales de la orden. Todas las pantallas revisadas quedaron en 100.
- Los 4 pilares de operación (`docs/operacion.md`):
  - Registros: una línea por request en la API con ruta, estado, duración e id del usuario y de su organización, sin datos personales.
  - Monitoreo de errores: Sentry en la API, en el servidor de la web y en el navegador, con source maps y sin mandar IP, cuerpos ni cookies. Probé que llegara un error de cada uno.
  - Disponibilidad: UptimeRobot visita `/api/health` cada 5 minutos y avisa por correo.
  - Respaldos: un workflow diario copia la base de producción y los documentos de S3 a un bucket aparte, en otra región y otro proveedor que la base.
- Restauración de prueba: saqué un respaldo de producción y lo restauré en un PostgreSQL vacío en Docker. Las 29 tablas quedaron con las mismas filas.
- Pruebas nuevas: avisos al motorista, gestión de órdenes por la plataforma (preparación, completar y cancelar), embudo del mes y salud.
- Apliqué la migración de `notifications` en la base de pruebas y en la de producción antes de mezclar el PR.
- Publiqué el release `semana-9`.

## Por qué

La semana pedía dejar la app lista para usarse de verdad: que se pueda instalar en el teléfono, que se vea bien al compartirla, que sepamos si se cae y que podamos recuperar los datos. Los avisos al motorista estaban en el plan para esta semana: sin ellos, el motorista solo se entera de una orden nueva si está mirando la lista.

## Qué decidí y por qué

- Los avisos se guardan en la base y la app los pide junto con la lista de órdenes cada 10 segundos, en vez de usar notificaciones push. Push necesita un proyecto de EAS, credenciales de Apple y de Google, y una compilación nueva de la app. Con lo que hay hoy, el motorista ve el aviso y siente la vibración mientras tiene la app abierta, que es como trabaja en la calle.
- El aviso se guarda en la misma transacción que cambia la orden: si la asignación falla, no queda un aviso suelto.
- El service worker nunca guarda páginas: tienen pedidos y efectivo que no pueden quedar viejos. Solo guarda los archivos de `/_next/static` y la página sin conexión.
- La tasa de entrega es la métrica clave porque resume lo que le prometemos al comercio: que lo que entra, llega.
- En el embudo, "recogida" cuenta también las órdenes que Volá! completa desde el panel sin que el motorista marque "en camino".
- Primero armé el monitor con un cron de GitHub Actions, pero el cron puede atrasarse bastante. Lo cambié por UptimeRobot, que revisa cada 5 minutos. Visita `/api/health` de la web, que ya incluye la API y la base.
- Los respaldos van a AWS en us-west-2: la base está en Railway y los documentos en us-east-2, así que si se cae un proveedor o una región, queda la copia. Los de la base se borran a los 30 días.
- Sentry por defecto manda la IP, los cuerpos de los requests y los query strings. Los apagué porque traen nombres, teléfonos y direcciones de clientes; del usuario solo va el id.
- Los respaldos no se suben al repo porque es público y tienen datos personales.

## Qué le pedí a la IA

- Revisar qué faltaba de la entrega de la semana 9 en el repo y hacerlo todo con commits separados para revisarlos fácil.
- Le pasé las definiciones del curso de los 4 pilares de operación y de los 5 principios de experiencia. Creé las cuentas de Sentry y UptimeRobot y cargué las variables de producción.
- Le di permiso para sacar el respaldo de producción y hacer la restauración de prueba, aplicar la migración en las dos bases, mezclar el PR, publicar el release, crear el bucket de respaldos y crear los proyectos de Sentry.

## Qué acepté, cambié o descarté

Acepté los avisos dentro de la app, el embudo, la PWA, Sentry, UptimeRobot y los respaldos diarios.

Cambié el monitor de GitHub Actions por UptimeRobot y los respaldos manuales por un workflow diario.

Descarté por ahora: notificaciones push (necesitan EAS y credenciales de las tiendas), Sentry en la app de motoristas (necesita un módulo nativo y recompilar), Session Replay y avisar al motorista cuando cancelan su orden.

## Qué aprendí

- Un proxy que manda todo al login esconde la página 404 y también `robots.txt` y el manifest. Es mejor proteger solo las rutas privadas.
- Las pestañas de Radix son para paneles dentro de la misma página. Para navegar entre páginas, un lector de pantalla necesita enlaces con `aria-current`.
- Un respaldo no sirve si nunca se probó restaurarlo. Comparar las filas por tabla es una forma rápida de saber que no se perdió nada.
