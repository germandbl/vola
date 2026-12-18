# Semana 10

## Qué hice

- Correos de solicitudes de cuenta con Resend: cuando el superadmin aprueba o rechaza una solicitud, la persona recibe un correo. Si se aprobó, el comercio recibe el enlace al panel y el motorista la indicación de entrar a la app. Si se rechazó, recibe el motivo y el enlace para pedir la cuenta de nuevo.
- Pruebas: los correos de aprobación y de rechazo, y que la aprobación se guarde aunque falle el envío.

## Por qué

El piso de app completa pide notificaciones por correo, push o mensajería en algún flujo del negocio. Los avisos al motorista de la semana 9 se ven solo dentro de la app. Antes, quien pedía una cuenta solo se enteraba del resultado si entraba a revisar el estado con su código.

## Qué decidí y por qué

- Correo y no push: el correo ya lo tenemos de cada solicitud, no necesita credenciales de las tiendas ni recompilar la app de motoristas.
- La API llama directo a Resend con `fetch`, igual que a Google Maps, sin agregar el SDK.
- El correo sale después de guardar la revisión. Si Resend falla, la revisión ya quedó hecha y repetirla daría conflicto; el error queda en Sentry y la persona igual ve el resultado en "Estado de solicitud".
- En las pruebas, un servicio falso reemplaza a Resend para que no salgan correos reales.

## Qué le pedí a la IA

- Revisar el piso de app completa contra el repo. Encontró que el punto de notificaciones no cumplía y propuso los correos de solicitudes de cuenta.
- Implementarlo con Resend, hacer el commit, abrir el PR y escribir esta bitácora.

## Qué acepté, cambié o descarté

Acepté los correos de aprobación y rechazo. Descarté por ahora el correo al enviar la solicitud, porque la página ya le muestra el código.
