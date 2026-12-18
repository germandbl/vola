# Semana 10

## Qué hice

- Correos de solicitudes de cuenta con Resend: cuando el superadmin aprueba o rechaza una solicitud, la persona recibe un correo. Si se aprobó, el comercio recibe el enlace al panel y el motorista la indicación de entrar a la app. Si se rechazó, recibe el motivo y el enlace para pedir la cuenta de nuevo.
- Pruebas: los correos de aprobación y de rechazo, y que la aprobación se guarde aunque falle el envío.
- Cuentas de demostración: el script `db:create-demo-accounts` crea una cuenta por rol (superadmin, administrador y agente de Volá!, administrador y agente de un comercio, y motorista) y el comercio ficticio "Pupusería La Demo" con su sucursal y su tarifa. Lo corrí en producción.
- Manual de usuario por rol en `docs/manual.md`, con pasos y 32 capturas en `docs/manual/`.
- README final: estructura del repo, variables de entorno sin valores, cómo publicar cada parte y enlaces a toda la documentación.
- Recorrido guiado de la demo en `docs/demo.md`: los 4 pasos con su URL, las cuentas demo y el guion de cinco minutos.
- Presentación del producto publicada en https://vola-omega.vercel.app/presentacion.html: un solo HTML sin archivos externos, con las 8 secciones.
- Publiqué el release `semana-10`.

## Por qué

El piso de app completa pide notificaciones por correo, push o mensajería en algún flujo del negocio. Los avisos al motorista de la semana 9 se ven solo dentro de la app. Antes, quien pedía una cuenta solo se enteraba del resultado si entraba a revisar el estado con su código.

Para la demo y la sustentación hace falta poder entrar con cada rol sin usar datos reales, y el usuario necesita un manual de su rol, sin tablas ni detalles técnicos.

## Qué decidí y por qué

- Correo y no push: el correo ya lo tenemos de cada solicitud, no necesita credenciales de las tiendas ni recompilar la app de motoristas.
- La API llama directo a Resend con `fetch`, igual que a Google Maps, sin agregar el SDK.
- El correo sale después de guardar la revisión. Si Resend falla, la revisión ya quedó hecha y repetirla daría conflicto; el error queda en Sentry y la persona igual ve el resultado en "Estado de solicitud".
- En las pruebas, un servicio falso reemplaza a Resend para que no salgan correos reales.
- Las cuentas demo usan el dominio `.test`, que está reservado: ningún correo llega a una persona real.
- La contraseña de las cuentas demo se pasa al correr el script y no queda en el repo, que es público.
- El script crea todo en una transacción y no hace nada si alguna cuenta ya existe: en producción no quedan cuentas a medias ni duplicadas.
- Moví las funciones del seed a `seed-helpers.ts` para que el script de demo las use sin copiarlas.
- Las capturas del manual se tomaron en local con los datos ficticios del seed, no en producción, para no mostrar datos reales. Las de la app de motoristas salen del simulador de iPhone, porque la app no corre en su versión web.
- El manual va ordenado por rol para que cada persona lea solo su parte.
- La presentación vive en `apps/web/public`, así se publica con la web en cada deploy y no necesita otro hosting. La fuente, el logo y las capturas van dentro del archivo como data URI, y el diagrama de arquitectura es un SVG escrito en el mismo HTML.
- El recorrido sigue una sola orden de principio a fin con tres roles: el comercio la crea, el motorista la entrega y Volá! recibe el efectivo. Es el flujo central del producto.
- Las contraseñas de las cuentas demo no están en el README ni en `docs/demo.md`, porque el repo es público.

## Qué le pedí a la IA

- Revisar el piso de app completa contra el repo. Encontró que el punto de notificaciones no cumplía y propuso los correos de solicitudes de cuenta.
- Implementarlo con Resend, hacer el commit, abrir el PR y escribir esta bitácora.
- Crear las cuentas de demostración con un script y escribir el manual por rol con capturas tomadas en local. El script en producción lo corrí yo.
- Revisar qué faltaba de la entrega de la semana 10 y hacerlo todo: mezclar los PRs, el README final, el recorrido guiado, la presentación y el release.

## Qué acepté, cambié o descarté

Acepté los correos de aprobación y rechazo. Descarté por ahora el correo al enviar la solicitud, porque la página ya le muestra el código.

Acepté el script de cuentas demo y el manual. Las capturas iban a salir de la versión web de la app de motoristas, pero no corre en web; las tomé del simulador de iPhone.

## Trabajo futuro

- Verificar un dominio en Resend: hoy los correos solo le llegan al dueño de la cuenta de Resend.
- Cambiar la contraseña de las cuentas demo por una más larga y quitar el superadmin demo después de la sustentación.
- Que cada usuario pueda cambiar su contraseña desde el panel.
