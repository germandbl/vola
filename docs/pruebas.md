# Pruebas

Las pruebas se escriben donde un error cuesta más: el dinero, los permisos y las reglas del negocio. Cada foco de riesgo se prueba en el nivel más barato que lo cubre: unitarias para las reglas puras, integración para lo que depende de la base de datos y de la API, y una prueba de extremo a extremo del flujo central.

## Niveles

| Nivel | Qué prueba | Dónde | Herramienta |
| --- | --- | --- | --- |
| Unitarias | Reglas puras: cálculos de dinero, transiciones de estado, permisos por rol, validación de formularios. Sin base de datos ni red. | `packages/shared/src/*.spec.ts` y `apps/api/src/**/*.spec.ts` | Vitest |
| Integración | Un endpoint de la API con sus guards, services y consultas contra PostgreSQL real. Revisa respuestas HTTP (200, 400, 401, 403, 404, 409) y lo que queda guardado. | `apps/api/test/*.e2e-spec.ts` | Vitest, Supertest y Nest Testing |
| Extremo a extremo | El flujo central completo por HTTP, como lo usan el panel y la app de motoristas: crear la orden, asignarla, entregarla, seguirla y liquidar el efectivo. | `apps/api/test/order-delivery.e2e-spec.ts` | Vitest, Supertest y PostgreSQL |

Las pruebas de integración y de extremo a extremo levantan la API completa (`AppModule`) contra una base PostgreSQL vacía con las migraciones aplicadas. Cada archivo vacía la base al empezar y crea sus propios datos, así que corren uno a la vez. El helper `apps/api/test/support/test-app.ts` se niega a correr si `DATABASE_URL` no apunta a `localhost`, para no borrar por error la base de Railway.

## Focos de riesgo

### 1. Dinero

Qué puede salir mal: cobrar mal un envío, liquidar el mismo efectivo dos veces, facturar una orden dos veces o un día que todavía no termina.

| Regla | Nivel | Prueba |
| --- | --- | --- |
| Tarifa de envío por distancia: rangos, km extra y redondeo | Unitaria | `delivery-fees.spec.ts` |
| Tarifa por cantidad de órdenes del mes | Unitaria | `order-count-fees.spec.ts` |
| Contrato de software: órdenes incluidas, excedente, prorrateo por días, contrato con 0 incluidas y conversión con tasa de cambio | Unitaria | `software-contracts.spec.ts` |
| Subtotal y total de la orden con decimales | Unitaria | `orders.spec.ts` |
| Días de la región (UTC-6) para facturar por fecha | Unitaria | `region-calendar.spec.ts` |
| El efectivo de una orden entregada queda pendiente con su monto, se liquida una vez y la segunda vez responde 409 | Extremo a extremo | `order-delivery.e2e-spec.ts` |
| Se factura el envío de Volá! de las órdenes entregadas, lo pendiente queda en cero y el pago se registra una sola vez | Integración | `invoices.e2e-spec.ts` |
| No se facturan los mismos días dos veces ni un día que no ha terminado | Integración | `invoices.e2e-spec.ts` |

### 2. Permisos

Qué puede salir mal: que un comercio vea o cambie datos de otro, que alguien sin permiso cree órdenes, facture o apruebe cuentas.

| Regla | Nivel | Prueba |
| --- | --- | --- |
| Cada rol y permiso suelto según la matriz de `docs/permisos.md` | Unitaria | `organization-access.spec.ts` |
| Solo el superadmin revisa solicitudes de cuenta | Unitaria e integración | `organization-access.spec.ts`, `account-requests.e2e-spec.ts` |
| Sin sesión, la API responde 401 | Integración | `auth.e2e-spec.ts`, `permissions.e2e-spec.ts` |
| El administrador de un comercio ve su organización y no la de otro (403) | Integración | `permissions.e2e-spec.ts` |
| Una orden de otra organización responde 404 y no aparece en la lista | Integración | `permissions.e2e-spec.ts` |
| No se crean órdenes para otra organización ni sin el permiso `orders.create` | Integración | `permissions.e2e-spec.ts` |
| Facturar es solo de Volá!; un agente sin `cash.settle` no liquida efectivo | Integración | `permissions.e2e-spec.ts` |

### 3. Reglas del negocio

Qué puede salir mal: una orden que salta estados, datos inválidos guardados o una cuenta creada sin revisión.

| Regla | Nivel | Prueba |
| --- | --- | --- |
| El motorista avanza la orden un paso a la vez, no salta pasos, no mueve una orden terminada y cancela solo con motivo | Unitaria e integración | `orders.spec.ts`, `order-delivery.e2e-spec.ts` |
| Preparación del comercio y cuándo se puede cambiar de motorista | Unitaria | `orders.spec.ts` |
| País del motorista: uno de Volá! necesita país; uno de cliente trabaja en el país del cliente. Volá! no tiene país | Unitaria e integración | `drivers.spec.ts`, `drivers.e2e-spec.ts` |
| Comercios que atiende un motorista: uno de cliente, solo los de su cliente; uno de Volá!, solo los de su país | Unitaria e integración | `drivers.spec.ts`, `drivers.e2e-spec.ts` |
| Filtros de las listas: se aplican en la API, respetan la paginación y un filtro inválido se ignora en vez de fallar | Unitaria e integración | `list-filters.spec.ts`, `list-filters.e2e-spec.ts` |
| Todas las listas del panel vienen paginadas desde la API, también las que se arman agrupando | Integración | `pagination.e2e-spec.ts` |
| Horario de sucursales: días cerrados y horas en orden | Unitaria | `branches.spec.ts` |
| Contraseñas guardadas con hash y comparadas bien | Unitaria | `passwords.spec.ts` |
| Documentos de la solicitud: tipo, tamaño y que no falte ninguno | Unitaria e integración | `account-requests.spec.ts`, `account-requests.e2e-spec.ts` |
| Código de solicitud: se acepta con guion, espacios o minúsculas y nunca con caracteres confusos | Unitaria | `account-requests.spec.ts` |
| Solicitud de comercio aprobada: crea la organización y su administrador, que inicia sesión | Integración | `account-requests.e2e-spec.ts` |
| Solicitud de motorista aprobada: crea un motorista de Volá! | Integración | `account-requests.e2e-spec.ts` |
| Solicitud rechazada: muestra el motivo, no crea la cuenta y la persona puede volver a pedir | Integración | `account-requests.e2e-spec.ts` |
| Si falla la subida de un documento, no se guarda la solicitud ni queda ningún archivo en el bucket | Integración | `account-requests.e2e-spec.ts` |
| Un email con cuenta o con una solicitud en revisión no puede pedir otra | Integración | `account-requests.e2e-spec.ts` |
| Una solicitud no se aprueba dos veces (409) | Integración | `account-requests.e2e-spec.ts` |
| Volá! marca la preparación paso a paso, completa una orden y la cancela solo con motivo; una orden terminada no se cancela (409) | Integración | `order-management.e2e-spec.ts` |
| Al asignar, reasignar o liberar una orden, el motorista que la recibe o la pierde tiene un aviso, y nadie marca como leído el aviso de otro | Integración | `notifications.e2e-spec.ts` |
| Embudo del mes y tasa de entrega: cada usuario cuenta solo sus órdenes | Unitaria e integración | `reports.spec.ts`, `reports.e2e-spec.ts` |
| El endpoint de salud responde JSON cuando la base contesta | Integración | `app.e2e-spec.ts` |

### 4. Lo que no se prueba automáticamente y por qué

- **Pantallas de la web y de la app**: cambian seguido y la lógica está en `packages/shared` y en la API, que sí se prueban. En el CI la web pasa lint y compila, y la app de motoristas pasa el chequeo de tipos. Los flujos nuevos se prueban a mano en el navegador antes de mezclar.
- **Google Maps**: las pruebas usan comercios que cobran por cantidad de órdenes, así no dependen de la red ni de una clave. El cálculo por distancia se prueba en unitarias con la distancia ya dada.
- **S3**: las pruebas reemplazan el bucket por uno en memoria (`test/support/fake-document-storage.ts`), así ni el CI ni las pruebas locales necesitan credenciales ni tocan el bucket real. La subida real y la URL firmada se prueban a mano.
- **Ubicación en segundo plano del motorista**: es código nativo de iOS y Android; se prueba a mano en un teléfono.

## Cómo correrlas

```sh
# Unitarias
pnpm --filter @vola/shared test
pnpm --filter ./apps/api test

# Integración y extremo a extremo: necesitan un PostgreSQL local vacío
docker run -d --name vola-test-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=vola_test -p 55432:5432 postgres:17
export DATABASE_URL=postgres://postgres:postgres@localhost:55432/vola_test
pnpm --filter ./apps/api db:migrate
pnpm --filter ./apps/api test:e2e
```

## Integración continua

`.github/workflows/ci.yml` corre en cada push y en cada pull request, en cuatro trabajos:

- **Shared**: compila `packages/shared` y corre sus pruebas unitarias.
- **API**: lint, compilación, pruebas unitarias, migraciones sobre un PostgreSQL temporal del CI y pruebas de integración y de extremo a extremo.
- **Web**: lint y compilación de Next.js.
- **App de motoristas**: chequeo de tipos.

La rama `main` está protegida: solo recibe cambios por pull request y los cuatro trabajos tienen que pasar antes de mezclar.
