# Recorrido guiado

Demo de cinco minutos en producción: un comercio manda a entregar un pedido, un motorista lo lleva, el cliente lo sigue y Volá! recibe el efectivo.

## Cuentas de demostración

Todas tienen datos ficticios y el dominio `.test`, que no recibe correos reales. La contraseña se entrega aparte; no está en el repo.

- Superadmin: `superadmin@vola-demo.test`
- Administrador de Volá!: `admin.vola@vola-demo.test`
- Agente de Volá!: `agente.vola@vola-demo.test`
- Administrador del comercio "Pupusería La Demo": `admin.comercio@vola-demo.test`
- Agente del comercio: `agente.comercio@vola-demo.test`
- Motorista de Volá!: `motorista@vola-demo.test`

## Antes de empezar

- Abrí el panel en dos ventanas: una con el administrador del comercio y otra con el superadmin.
- En el teléfono, entrá a la app de motoristas con la cuenta del motorista y activá **Disponible para recibir órdenes**.

## Los 4 pasos

### 1. El comercio entra a su panel

URL: https://vola-omega.vercel.app/login

> "Volá! es para comercios que hoy coordinan sus entregas por WhatsApp y anotan el efectivo en un cuaderno. Entro como la administradora de Pupusería La Demo. En el inicio veo mi día: órdenes, ventas, órdenes en curso y la tasa de entrega del mes, que me dice de cada 100 pedidos cuántos llegaron."

Tiempo: 45 segundos.

### 2. Crea una orden

URL: https://vola-omega.vercel.app/ordenes/nueva

> "Llega un pedido por teléfono. Elijo la sucursal, escribo el cliente, busco la dirección en el mapa, agrego los productos y marco que paga en efectivo. Al guardar, Volá! calcula lo que le cobra al comercio por el envío según la distancia por calle y su tarifa."

Tiempo: 1 minuto.

### 3. Asigna un motorista y el cliente sigue el pedido

URL: https://vola-omega.vercel.app/ordenes

> "En Órdenes, la nueva aparece sin motorista. Toco Asignar: solo salen los motoristas disponibles que atienden este comercio. Al asignarla, al motorista le vibra el teléfono con el aviso."

Mostrá el teléfono: el motorista toca **Salir a la sucursal**, **Llegué a la sucursal** y **Salir a entregar**.

> "Mientras tanto, en el panel la orden cambia sola de estado. Abro el detalle y copio el enlace de seguimiento: es lo que le mando al cliente. Sin cuenta ni app, ve quién lleva su pedido y por dónde va en el mapa."

Abrí el enlace (`/seguimiento/...`). Después, en el teléfono, tocá **Marcar entregada** y confirmá: la app recuerda cuánto efectivo cobrar.

Tiempo: 2 minutos.

### 4. Volá! recibe el efectivo

URL: https://vola-omega.vercel.app/liquidaciones

> "Ahora soy el superadmin. El motorista cobró en efectivo y lo tiene en la mano: acá aparece con su monto. Cuando me lo entrega, toco Recibir efectivo y confirmo. Queda en el historial, el comercio ve que Volá! ya tiene su dinero, y todo queda en la bitácora de auditoría: quién hizo qué y cuándo. Se acabó el cuaderno."

Tiempo: 1 minuto.

## Cierre

> "Tres roles, una sola orden de principio a fin: el comercio la crea, el motorista la entrega, el cliente la sigue y el efectivo queda cuadrado."

Tiempo: 15 segundos.
