# Semana 7

## Qué hice

- Escribí `docs/pruebas.md` con la estrategia de pruebas por foco de riesgo (dinero, permisos y reglas del negocio) y por nivel (unitarias, integración y extremo a extremo).
- Agregué pruebas automatizadas:
  - De integración contra PostgreSQL real: permisos entre organizaciones, facturación de envíos sin facturar dos veces y solicitudes de cuenta.
  - De extremo a extremo del flujo central: crear la orden, asignarla, que el motorista la entregue, verla en el seguimiento público y liquidar el efectivo una sola vez.
  - Arreglé dos pruebas de órdenes que fallaban desde que se agregó el método de pago.
- Agregué el workflow `.github/workflows/ci.yml`, que corre en cada push y pull request: lint, compilación, pruebas unitarias, migraciones y pruebas de integración de la API, compilación de la web y chequeo de tipos de la app de motoristas. Protegí `main` para que solo reciba pull requests con el CI en verde (PR #97).
- Agregué el tercer flujo completo, solicitud y aprobación de cuentas (#21, #22, #23, PR #98):
  - Un motorista o un comercio piden su cuenta desde la web, sin iniciar sesión. El motorista sube su documento de identidad y su licencia.
  - Al enviar reciben un código. En "Revisá el estado de tu solicitud" escriben ese código y ven si está en revisión, aprobada o rechazada con su motivo, sin esperar un correo.
  - El superadmin ve las solicitudes en el panel, abre los documentos y aprueba o rechaza con un motivo. Al aprobar un comercio se crean la organización y su administrador; al aprobar un motorista, un motorista de Volá!.
- Apliqué la migración en la base de pruebas y en la de producción antes de mezclar el PR, y revisé que la web en producción ya mostrara las páginas nuevas.
- Registré la decisión de guardar los documentos en la base de datos (`docs/decisiones/0003-documentos-en-la-base-de-datos.md`) y actualicé `docs/modelo-datos.md` y `docs/permisos.md`.
- Publiqué el release `semana-7`.

## Por qué este flujo

Era lo que seguía en el plan para la semana 7, y hoy cada cuenta nueva la tiene que crear Volá! a mano. Con las solicitudes, los motoristas y los comercios piden su cuenta solos y Volá! solo revisa. En vez de mandar avisos por correo, la persona vuelve a la página de estado con su código; así no hace falta un servicio de correo todavía.

## Qué decidí y por qué

- El estado se consulta con un código aleatorio de 8 caracteres y no con el email, para que nadie vea la solicitud de otra persona escribiendo su correo. El código no usa 0, O, 1, I ni L para que no se confundan.
- La persona elige su contraseña al pedir la cuenta. Se guarda con hash mientras la solicitud está pendiente y se borra al revisarla.
- Una persona no puede tener dos solicitudes en revisión con el mismo email, pero sí puede volver a pedir si la rechazaron.
- Solo el superadmin revisa solicitudes, porque aprobar un comercio crea una organización, igual que crearla a mano.
- Los documentos se guardan en PostgreSQL, hasta 2 MB cada uno, porque son pocos y no hay almacenamiento de archivos configurado. El límite viene de Vercel, que no acepta pedidos de más de 4.5 MB.
- Las pruebas de integración corren contra PostgreSQL real y no contra datos simulados, porque los errores de dinero y permisos suelen estar en las consultas. Se niegan a correr si la base no es local.
- La prueba de extremo a extremo recorre el flujo central por la API, que es lo que usan la web y la app; las pantallas se prueban a mano.

## Qué le pedí a la IA

- Ayuda para cumplir la entrega de la semana: la estrategia de pruebas, las pruebas, el workflow, el tercer flujo, los PRs, el release y esta bitácora.
- Que me preguntara qué flujo construir. Elegí la solicitud de cuentas y le pedí agregar una opción para ver el estado de la solicitud en lugar de mandar avisos.
- El código del flujo en la API, la web y `packages/shared`, con su migración y sus pruebas.
- Probar el flujo completo en un navegador contra una base local antes de abrir el PR, aplicar la migración en las dos bases y mezclar los PRs con el CI en verde.

## Qué acepté, cambié o descarté

Acepté la estrategia de pruebas, el workflow y la estructura del flujo.

Cambié el flujo para que la persona revise su estado con un código en lugar de recibir avisos.

Descarté por ahora: avisos por correo, solicitudes de cuenta desde la app de motoristas, recuperar el código si se pierde y un límite de solicitudes por persona contra el spam.

## Qué aprendí

- Las pruebas que ya existían no corrían en ningún lado, por eso dos fallaban desde la semana 5 sin que nadie lo notara. Con el CI eso ya no pasa.
- Probar contra la base real corrigió supuestos equivocados de las pruebas (por ejemplo, qué código HTTP devuelve generar una factura), que una prueba con datos simulados habría repetido.
- Un índice único parcial (`WHERE status = 'pending'`) resuelve en la base una regla que si no habría que cuidar en el código.
