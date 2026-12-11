# Semana 9

## Qué hice

- Endpoint de salud: `GET /health` en la API revisa la base de datos y `GET /api/health` en la web revisa la web, la API y la base con una sola dirección.
- Lo básico para compartir y encontrar la app: `robots.txt`, descripción, Open Graph con imagen y una página 404 propia. Antes, cualquier dirección que no existía mandaba al login; ahora el proxy solo protege las rutas del panel.
- El panel se puede instalar como PWA: manifest, íconos (también el maskable de Android y el de iOS), metadatos de iOS y un service worker que guarda los archivos estáticos y muestra una página "No hay conexión" cuando no hay internet.
- Avisos al motorista (PR #115): cuando le asignan, le reasignan o le liberan una orden, la API guarda un aviso en la tabla nueva `notifications` y la app de motoristas lo muestra arriba de la lista con vibración. El motorista lo marca como leído con "Entendido".
- Panel con métrica clave y embudo: la tasa de entrega del mes (de cada 100 órdenes creadas, cuántas llegaron al cliente) y el embudo creadas → con motorista → recogidas en sucursal → entregadas. Los reportes con exportación a Excel ya estaban desde la semana 8.
- Accesibilidad: pasé Lighthouse por las pantallas principales. Las pestañas de sección (órdenes, solicitudes, liquidaciones) eran pestañas de Radix sin paneles y con poco contraste; ahora son enlaces de navegación con `aria-current`. Arreglé una lista de definiciones mal armada en los totales de la orden. Todas las pantallas revisadas quedaron en 100.
- Operación (`docs/operacion.md`): métricas antes y después, un log por request en la API, un monitor en GitHub Actions cada 15 minutos que avisa por correo si producción falla, y scripts de respaldo y de prueba de restauración.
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
- El monitor corre en GitHub Actions y no en un servicio aparte, para no sumar otra cuenta. Revisa `/api/health` de la web, que ya incluye la API y la base.
- Los respaldos no se suben al repo porque es público y tienen datos personales.

## Qué le pedí a la IA

- Revisar qué faltaba de la entrega de la semana 9 en el repo y hacerlo todo con commits separados para revisarlos fácil.
- Le di permiso para sacar el respaldo de producción y hacer la restauración de prueba, aplicar la migración en las dos bases, mezclar el PR y publicar el release.

## Qué acepté, cambié o descarté

Acepté los avisos dentro de la app, el embudo, la PWA, el monitor en GitHub Actions y los scripts de respaldo.

Descarté por ahora: notificaciones push (necesitan EAS y credenciales de las tiendas), un servicio externo de errores como Sentry y avisar al motorista cuando cancelan su orden.

## Qué aprendí

- Un proxy que manda todo al login esconde la página 404 y también `robots.txt` y el manifest. Es mejor proteger solo las rutas privadas.
- Las pestañas de Radix son para paneles dentro de la misma página. Para navegar entre páginas, un lector de pantalla necesita enlaces con `aria-current`.
- Un respaldo no sirve si nunca se probó restaurarlo. Comparar las filas por tabla es una forma rápida de saber que no se perdió nada.
