# Modelo de datos

## Diagrama

```mermaid
erDiagram
  countries |o--o{ organizations : "tiene"
  countries ||--o{ drivers : "tiene"
  organizations ||--o{ users : "tiene"
  organizations ||--o{ teams : "tiene"
  merchants ||--o{ driver_merchant_assignments : "recibe"
  organizations ||--o{ merchants : "tiene"
  merchants ||--o| delivery_fee_rates : "cobra"
  merchants ||--o{ order_count_fee_ranges : "cobra"
  merchants ||--o{ branches : "tiene"
  branches ||--o{ branch_opening_hours : "abre"
  organizations ||--o{ customers : "tiene"
  customers ||--o{ orders : "pide"
  branches ||--o{ orders : "despacha"
  users ||--o{ orders : "crea"
  orders ||--o{ order_items : "lleva"
  drivers ||--o{ orders : "entrega"
  orders ||--o{ order_status_changes : "cambia"
  users ||--o{ order_status_changes : "hace"
  delivery_fee_rates ||--o{ delivery_fee_rate_ranges : "tiene"
  roles ||--o{ users : "asigna"
  roles ||--o{ role_permissions : "tiene"
  users ||--o{ user_permissions : "tiene"
  users ||--o| drivers : "es"
  users ||--o{ team_members : "pertenece"
  users ||--o{ sessions : "abre"
  teams ||--o{ team_members : "tiene"
  countries ||--o{ account_requests : "tiene"
  users |o--o{ account_requests : "revisa"
  account_requests ||--o{ account_request_documents : "lleva"
  users |o--o{ audit_logs : "hace"
  organizations |o--o{ audit_logs : "registra"
  users ||--o{ notifications : "recibe"
  orders ||--o{ notifications : "avisa"
  drivers ||--o{ driver_merchant_assignments : "trabaja en"

  countries {
    bigint id PK
    varchar name UK
    varchar code UK
    varchar currency
    timestamp created_at
  }
  organizations {
    bigint id PK
    varchar name
    bigint country_id FK
    organization_types type
    timestamp created_at
  }
  roles {
    bigint id PK
    varchar name UK
    timestamp created_at
  }
  role_permissions {
    bigint id PK
    bigint role_id FK
    varchar permission_key
    timestamp created_at
  }
  users {
    bigint id PK
    varchar name
    varchar email UK
    varchar password_hash
    varchar phone_number
    bigint role_id FK
    bigint organization_id FK
    timestamp created_at
  }
  user_permissions {
    bigint id PK
    bigint user_id FK
    varchar permission_key
    timestamp created_at
  }
  drivers {
    bigint id PK
    bigint user_id FK, UK
    bigint country_id FK
    boolean is_available
    timestamp created_at
  }
  driver_merchant_assignments {
    bigint id PK
    bigint driver_id FK
    bigint merchant_id FK
    timestamp created_at
  }
  teams {
    bigint id PK
    varchar name
    bigint organization_id FK
    timestamp created_at
  }
  team_members {
    bigint id PK
    bigint user_id FK
    bigint team_id FK
    timestamp created_at
  }
  merchants {
    bigint id PK
    bigint organization_id FK
    varchar name
    varchar contact_name
    varchar contact_email
    varchar contact_phone
    delivery_fee_bases delivery_fee_basis
    timestamp created_at
  }
  delivery_fee_rates {
    bigint id PK
    bigint merchant_id FK, UK
    numeric extra_fee_per_km
    timestamp created_at
  }
  delivery_fee_rate_ranges {
    bigint id PK
    bigint rate_id FK
    numeric up_to_km
    numeric fee
    timestamp created_at
  }
  order_count_fee_ranges {
    bigint id PK
    bigint merchant_id FK
    integer up_to_order_count
    numeric fee
    timestamp created_at
  }
  branches {
    bigint id PK
    bigint merchant_id FK
    varchar name
    varchar address
    numeric latitude
    numeric longitude
    timestamp created_at
  }
  branch_opening_hours {
    bigint id PK
    bigint branch_id FK
    days_of_week day
    boolean is_open
    time opens_at
    time closes_at
    timestamp created_at
  }
  customers {
    bigint id PK
    bigint organization_id FK
    varchar name
    varchar phone_number
    timestamp created_at
  }
  orders {
    bigint id PK
    bigint organization_id FK
    bigint branch_id FK
    bigint customer_id FK
    bigint created_by_user_id FK
    order_statuses status
    varchar delivery_address
    numeric delivery_latitude
    numeric delivery_longitude
    numeric subtotal
    numeric customer_delivery_fee
    numeric total
    numeric vola_delivery_fee
    delivery_fee_bases delivery_fee_basis
    numeric distance_km
    bigint driver_id FK
    timestamp assigned_at
    timestamp status_changed_at
    varchar cancellation_reason
    timestamp preparation_started_at
    timestamp ready_at
    timestamp created_at
  }
  order_status_changes {
    bigint id PK
    bigint order_id FK
    order_statuses status
    varchar cancellation_reason
    bigint changed_by_user_id FK
    timestamp created_at
  }
  order_items {
    bigint id PK
    bigint order_id FK
    varchar name
    integer quantity
    numeric unit_price
    timestamp created_at
  }
  sessions {
    bigint id PK
    bigint user_id FK
    varchar token_hash UK
    timestamp expires_at
    timestamp created_at
  }
  account_requests {
    bigint id PK
    varchar code UK
    account_request_types type
    account_request_statuses status
    varchar name
    varchar email
    varchar phone_number
    varchar password_hash
    bigint country_id FK
    varchar business_name
    varchar rejection_reason
    bigint reviewed_by_user_id FK
    timestamp reviewed_at
    bigint created_user_id FK
    timestamp created_at
  }
  account_request_documents {
    bigint id PK
    bigint account_request_id FK
    driver_document_kinds kind
    varchar file_name
    varchar content_type
    integer size_bytes
    varchar storage_key UK
    timestamp created_at
  }
  audit_logs {
    bigint id PK
    bigint user_id FK
    bigint organization_id FK
    varchar action
    smallint status_code
    jsonb details
    timestamp created_at
  }
  notifications {
    bigint id PK
    bigint user_id FK
    notification_kinds kind
    bigint order_id FK
    timestamp read_at
    timestamp created_at
  }
```

Relaciones:
- Uno a muchos: un país tiene muchas organizaciones y muchos motoristas; una organización tiene muchos usuarios, equipos y comercios; un rol tiene muchos usuarios y permisos; un usuario tiene muchos permisos y sesiones; una tarifa de envío tiene muchos rangos; un comercio tiene muchos rangos de tarifa por cantidad de pedidos y muchas sucursales; una sucursal tiene un horario por cada día de la semana; una organización tiene muchos clientes; un cliente, una sucursal y un usuario tienen muchos pedidos; un pedido tiene muchos productos; una solicitud de cuenta tiene muchos documentos; un país tiene muchas solicitudes; un usuario revisa muchas solicitudes; un usuario y una organización tienen muchas entradas en la bitácora de auditoría; un usuario y un pedido tienen muchos avisos.
- Uno a uno: un usuario puede ser un motorista; un comercio puede tener una tarifa de envío.
- Muchos a muchos: motoristas y comercios, a través de driver_merchant_assignments (un motorista atiende uno o más comercios); usuarios y equipos, a través de team_members.

## Diccionario de datos

Todas las tablas tienen `id` como llave primaria (bigint generado por la base) y `created_at` NOT NULL con la fecha de creación.

### countries

- Llaves foráneas: ninguna.
- NOT NULL: name, code, currency.
- UNIQUE: name, code.
- CHECK: code son 2 letras mayúsculas (ISO 3166). currency son 3 letras mayúsculas (ISO 4217).

### organizations

- Llaves foráneas: country_id → countries. Al borrar el país: se impide si tiene organizaciones.
- NOT NULL: name, type. country_id puede ser nulo: Volá! no tiene país porque opera en varios. Un cliente siempre tiene uno.
- UNIQUE: ninguna.
- CHECK: name no puede estar vacío. type solo puede ser merchant (un cliente) o platform (solo Volá!).

### roles

- Llaves foráneas: ninguna.
- NOT NULL: name.
- UNIQUE: name.
- CHECK: name solo puede ser superadmin, administrator, agent o driver.

### role_permissions

- Llaves foráneas: role_id → roles. Al borrar el rol: se borran sus permisos.
- NOT NULL: role_id, permission_key.
- UNIQUE: role_id con permission_key.
- CHECK: permission_key solo puede ser organizations.view, delivery_fees.manage, merchants.manage, orders.create, drivers.manage, orders.assign u orders.manage.

### users

- Llaves foráneas: role_id → roles y organization_id → organizations. Al borrar el rol o la organización: se impide si tiene usuarios.
- NOT NULL: name, email, password_hash, phone_number, role_id, organization_id.
- UNIQUE: email.
- CHECK: name y phone_number no pueden estar vacíos. email tiene que estar en minúsculas.

### user_permissions

- Llaves foráneas: user_id → users. Al borrar el usuario: se borran sus permisos.
- NOT NULL: user_id, permission_key.
- UNIQUE: user_id con permission_key.
- CHECK: permission_key solo puede ser organizations.view, delivery_fees.manage, merchants.manage, orders.create, drivers.manage, orders.assign u orders.manage.

### drivers

- Llaves foráneas: user_id → users y country_id → countries. Al borrar el usuario: se borra el motorista. Al borrar el país: se impide si tiene motoristas.
- NOT NULL: user_id, country_id, is_available. is_available arranca en falso: el motorista se marca disponible cuando empieza a trabajar.
- country_id: un motorista de cliente trabaja en el país de su cliente. A un motorista de Volá! se le elige el país al crearlo, o es el que puso en su solicitud de cuenta. Un motorista de Volá! solo atiende comercios de clientes de su país.
- UNIQUE: user_id.
- CHECK: ninguno.

### driver_merchant_assignments

- Llaves foráneas: driver_id → drivers y merchant_id → merchants. Al borrar el motorista o el comercio: se borran sus asignaciones.
- NOT NULL: driver_id, merchant_id.
- UNIQUE: driver_id con merchant_id.
- CHECK: ninguno.

### teams

- Llaves foráneas: organization_id → organizations. Al borrar la organización: se borran sus equipos.
- NOT NULL: name, organization_id.
- UNIQUE: organization_id con name.
- CHECK: name no puede estar vacío.

### team_members

- Llaves foráneas: user_id → users y team_id → teams. Al borrar el usuario o el equipo: se borra la membresía.
- NOT NULL: user_id, team_id.
- UNIQUE: team_id con user_id.
- CHECK: ninguno.

### merchants

- Llaves foráneas: organization_id → organizations. Al borrar la organización: se borran sus comercios.
- NOT NULL: organization_id, name, contact_name, contact_email, contact_phone. delivery_fee_basis puede ser nulo: el comercio todavía no eligió cómo cobra el envío.
- UNIQUE: organization_id con name.
- CHECK: name, contact_name y contact_phone no pueden estar vacíos. contact_email tiene que estar en minúsculas. delivery_fee_basis solo puede ser distance o completed_orders.

### delivery_fee_rates

- Llaves foráneas: merchant_id → merchants. Al borrar el comercio: se borra su tarifa.
- NOT NULL: merchant_id. extra_fee_per_km puede ser nulo: sin cobro por km extra, el último rango no tiene límite.
- UNIQUE: merchant_id.
- CHECK: extra_fee_per_km no puede ser negativo.

### delivery_fee_rate_ranges

- Llaves foráneas: rate_id → delivery_fee_rates. Al borrar la tarifa: se borran sus rangos.
- NOT NULL: rate_id, fee. up_to_km puede ser nulo: es el último rango, sin límite de km.
- UNIQUE: rate_id con up_to_km, contando los nulos como iguales (solo un rango sin límite por tarifa).
- CHECK: up_to_km mayor que 0. fee no puede ser negativo.

### order_count_fee_ranges

- Llaves foráneas: merchant_id → merchants. Al borrar el comercio: se borran sus rangos.
- NOT NULL: merchant_id, fee. up_to_order_count puede ser nulo: es el último rango, cubre todos los pedidos que siguen en el mes.
- UNIQUE: merchant_id con up_to_order_count, contando los nulos como iguales (solo un rango sin límite por comercio).
- CHECK: up_to_order_count mayor que 0. fee no puede ser negativo.

### branches

- Llaves foráneas: merchant_id → merchants. Al borrar el comercio: se borran sus sucursales.
- NOT NULL: merchant_id, name, address, latitude, longitude.
- UNIQUE: merchant_id con name.
- CHECK: name y address no pueden estar vacíos. latitude va de -90 a 90 y longitude de -180 a 180.

### branch_opening_hours

- Llaves foráneas: branch_id → branches. Al borrar la sucursal: se borra su horario.
- NOT NULL: branch_id, day, is_open. opens_at y closes_at pueden ser nulos: un día cerrado no lleva horas.
- UNIQUE: branch_id con day.
- CHECK: day solo puede ser un día de lunes a domingo. Un día abierto lleva opens_at y closes_at, con closes_at después de opens_at; un día cerrado no lleva ninguna de las dos.

### customers

- Llaves foráneas: organization_id → organizations. Al borrar la organización: se borran sus clientes.
- NOT NULL: organization_id, name, phone_number.
- UNIQUE: organization_id con phone_number. Un cliente se reconoce por su teléfono dentro de la organización.
- CHECK: name y phone_number no pueden estar vacíos.

### orders

- Llaves foráneas: organization_id → organizations, branch_id → branches, customer_id → customers, created_by_user_id → users y driver_id → drivers. Al borrar cualquiera de ellos: se impide si tiene pedidos.
- NOT NULL: todo menos distance_km, que solo se llena cuando el costo de Volá! se calculó por distancia, driver_id y assigned_at, que se llenan al asignar la orden a un motorista, y cancellation_reason, que solo tiene la orden cancelada. status_changed_at guarda la hora del último cambio de estado. preparation_started_at y ready_at los marca el comercio cuando empieza a preparar la orden y cuando queda lista para recoger.
- UNIQUE: ninguna.
- CHECK: status solo puede ser new, preparing, heading_to_branch, at_branch, on_the_way, delivered o cancelled. cancellation_reason se llena solo cuando status es cancelled. delivery_address no puede estar vacía. Los montos no pueden ser negativos. total es subtotal más customer_delivery_fee. driver_id y assigned_at se llenan juntos o ninguno. ready_at solo se llena si ya hay preparation_started_at.

### order_status_changes

- Llaves foráneas: order_id → orders y changed_by_user_id → users. Al borrar la orden: se borra su historial. Al borrar el usuario: se impide si cambió estados.
- NOT NULL: order_id, status, changed_by_user_id. cancellation_reason solo en cambios a cancelled.
- UNIQUE: ninguna.
- CHECK: cancellation_reason se llena solo cuando status es cancelled y no puede estar vacío.

### order_items

- Llaves foráneas: order_id → orders. Al borrar el pedido: se borran sus productos.
- NOT NULL: order_id, name, quantity, unit_price.
- UNIQUE: ninguna.
- CHECK: name no puede estar vacío. quantity mayor que 0. unit_price no puede ser negativo.

### sessions

- Llaves foráneas: user_id → users. Al borrar el usuario: se borran sus sesiones.
- NOT NULL: user_id, token_hash, expires_at.
- UNIQUE: token_hash.
- CHECK: expires_at tiene que ser posterior a created_at.

### account_requests

- Llaves foráneas: country_id → countries, reviewed_by_user_id → users y created_user_id → users. Al borrar el país: se impide si tiene solicitudes. Al borrar el usuario que revisó o el usuario creado: queda en nulo.
- NOT NULL: code, type, status, name, email, phone_number, country_id. password_hash solo mientras la solicitud está pendiente: al revisarla se borra. business_name solo en solicitudes de comercio. rejection_reason solo en rechazadas. reviewed_by_user_id, reviewed_at y created_user_id se llenan al revisar.
- UNIQUE: code. email entre las solicitudes pendientes (índice parcial): una persona no puede tener dos solicitudes en revisión, pero puede volver a pedir si la rechazaron.
- CHECK: type solo puede ser merchant o driver. status solo puede ser pending, approved o rejected. name no puede estar vacío. email tiene que estar en minúsculas. business_name va si y solo si type es merchant. Una pendiente tiene password_hash. reviewed_at va si y solo si ya no está pendiente. rejection_reason va si y solo si está rechazada.

### account_request_documents

- Llaves foráneas: account_request_id → account_requests. Al borrar la solicitud: se borran sus documentos.
- NOT NULL: todas las columnas.
- UNIQUE: account_request_id con kind (un documento de cada tipo por solicitud). storage_key.
- El archivo está en el bucket privado de S3; storage_key es su ruta ahí (ver `docs/decisiones/0004-documentos-en-s3.md`).
- CHECK: kind solo puede ser identity_document o driver_license. content_type solo puede ser application/pdf, image/jpeg o image/png. size_bytes mayor que 0 y hasta 2 MB.

### audit_logs

- Llaves foráneas: user_id → users y organization_id → organizations, las dos opcionales (van vacías en acciones sin sesión, como un inicio de sesión fallido o pedir una cuenta). Al borrar el usuario o la organización: no se permite si tienen entradas.
- NOT NULL: action, status_code, details, created_at.
- action es el método y la ruta de la API (por ejemplo `PUT /orders/:orderId/cancel`); status_code es lo que respondió el servidor; details guarda los ids de la ruta y, en los inicios de sesión, el email que se probó.
- Índices: created_at, y organization_id con created_at para la lista de cada comercio.
- Solo se insertan filas: la API no edita ni borra la bitácora.

### notifications

- Llaves foráneas: user_id → users (quien recibe el aviso, hoy siempre un motorista) y order_id → orders. Al borrar el usuario o el pedido: se borran sus avisos.
- NOT NULL: user_id, kind, order_id, created_at.
- kind solo puede ser order_assigned (le asignaron el pedido) u order_unassigned (se lo quitaron al reasignarlo o liberarlo). read_at va vacío hasta que el motorista toca "Entendido".
- Índice: user_id con read_at, para buscar los avisos sin leer de cada motorista.
