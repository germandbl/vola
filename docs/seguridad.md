# Seguridad

Revisión de Volá! contra las 5 amenazas: qué revisé, qué encontré y qué corregí. La app tiene tres partes: la API en Nest (Railway), el panel web en Next.js (Vercel) y la app de motoristas en Expo. La base es PostgreSQL en Railway y los documentos de identidad están en un bucket privado de S3.

## 1. Control de acceso roto

Qué revisé:

- Que todas las rutas de la API pidan sesión. El `AuthGuard` es global (`apps/api/src/auth/auth.guard.ts`): una ruta solo queda abierta si tiene `@Public()`. Las públicas son el inicio de sesión, la lista de países, el seguimiento de un pedido y pedir una cuenta o ver su estado.
- Que los permisos se revisen en el servidor y no solo en la pantalla. Las reglas están en `packages/shared/src/organization-access.ts` y cada service las llama antes de leer o escribir. La web esconde los menús que no te tocan, pero la API responde 403 aunque llames la ruta directo.
- Que cambiar un número en la URL no muestre datos de otro comercio. El servidor compara la organización del usuario con la del dato; una orden de otro comercio responde 404, como si no existiera.
- Que los enlaces públicos no se puedan adivinar: el seguimiento usa un UUID y el estado de una solicitud un código aleatorio de 8 caracteres.
- Las pruebas de integración de `apps/api/test/permissions.e2e-spec.ts` prueban esto contra PostgreSQL real en cada push.

Qué encontré:

- No encontré rutas sin revisión de permisos.
- No había registro de quién hizo cada acción, así que un abuso de permisos no se podía rastrear.
- El inicio de sesión aceptaba intentos sin límite, así que se podía probar contraseñas por fuerza bruta.

Qué corregí:

- Bitácora de auditoría (PR #109). Un interceptor global (`apps/api/src/audit-logs/audit-log.interceptor.ts`) guarda quién, qué, sobre qué id, cuándo y qué respondió el servidor en cada acción sensible, incluidos los intentos rechazados con 403 y los inicios de sesión fallidos. Se ve en el panel en "Auditoría" (`/auditoria`).
- Límite de intentos (PR #108). Después de 5 intentos fallidos con el mismo email, la API responde 429 durante 15 minutos (`apps/api/src/auth/login-attempts.service.ts`).

## 2. Inyección

Qué revisé:

- SQL: todas las consultas usan Drizzle, que manda los valores como parámetros. Busqué `sql.raw`: hay uno solo y recibe una constante del código, no datos del usuario. En las búsquedas con `LIKE` se escapan `%` y `_` (`apps/api/src/common/text-search.ts`).
- Entradas: cada body, query y parámetro de la API se valida con Zod en el servidor (`ZodValidationPipe`) o con los pipes de Nest para ids. Los esquemas están en `packages/shared` y la web usa los mismos.
- Scripts en lo que se muestra a otros: React escapa todo el texto y no usamos `dangerouslySetInnerHTML` en ningún lado.
- Archivos: los documentos de los motoristas.

Qué encontré:

- La API aceptaba un documento según el tipo que mandaba el navegador, que lo elige quien sube el archivo. Se podía subir una página HTML con un script diciendo que era un PDF.

Qué corregí:

- La API revisa los primeros bytes de cada archivo y solo acepta PDF, JPG o PNG de verdad (`apps/api/src/account-requests/document-signature.ts`, PR #108). Además del límite de 2 MB y de los tipos permitidos que ya había.

## 3. Datos sensibles expuestos

Qué revisé:

- Contraseñas: se guardan con scrypt y una sal aleatoria por usuario, y se comparan en tiempo constante (`apps/api/src/auth/passwords.ts`).
- Sesiones: en la base se guarda solo el hash del token. En la web, el token va en una cookie `httpOnly`, `secure` y `sameSite=lax`, así que ningún script de la página lo puede leer.
- Secretos: los `.env` no están en el repo, solo los `.env.example` sin valores. Busqué en todo el historial de git llaves de AWS, de Google y URLs de bases con contraseña, y no hay ninguna. En producción viven en las variables de Railway y Vercel.
- Archivos privados: los documentos de identidad están en un bucket de S3 privado. Solo el superadmin los abre, con una URL firmada que vence en 5 minutos.
- HTTPS: la web y la API se sirven solo por HTTPS.
- Respuestas públicas: el estado de una solicitud solo muestra el primer nombre, nunca email, teléfono ni documentos.

Qué encontré:

- El `.gitignore` de la raíz no ignoraba `.env`; solo lo hacían los de cada app, así que un `.env` en la raíz se podía subir por error.

Qué corregí:

- Agregué `.env` y `.env.*` al `.gitignore` de la raíz (PR #108).
- Publiqué la política de privacidad en `/privacidad` con qué datos guardamos, quién los ve y cómo pedir que los borremos (PR #110).

## 4. Configuración insegura

Qué revisé:

- Mensajes de error: Nest responde "Internal server error" sin detalles cuando algo falla sin control; los errores esperados explican qué pasó sin mostrar consultas ni rutas del servidor. La web muestra mensajes propios ("No pudimos cargar tu panel").
- Paneles de administración: todas las pantallas del panel pasan por `apps/web/proxy.ts`, que manda a `/login` a quien no tiene sesión, y además cada pantalla le pide a la API el usuario actual. No hay paneles de base de datos abiertos.
- Permisos por defecto: los usuarios nuevos solo pueden ser `administrator` o `agent`, y los agents empiezan sin permisos.
- Cabeceras de seguridad.

Qué encontré:

- Ni la web ni la API mandaban cabeceras de seguridad, y la API anunciaba que corre en Express con `X-Powered-By`.

Qué corregí (PR #108):

- La web manda `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security`, `Referrer-Policy` y una `Content-Security-Policy` que no deja meter la app en un marco, cambiar la base de los enlaces ni mandar formularios a otros sitios (`apps/web/next.config.ts`).
- La API usa `helmet` (`apps/api/src/main.ts`): las mismas cabeceras y sin `X-Powered-By`.

## 5. Componentes vulnerables

Qué revisé:

- Corrí `pnpm audit` en todo el monorepo.

Qué encontré:

- 47 vulnerabilidades: 1 crítica, 13 altas, 26 moderadas y 7 bajas. La crítica era `cross-spawn` dentro de ESLint. Las altas venían de `undici` y `tmp` dentro de `@nestjs/mau`, de `ws` y `zod` dentro del CLI de Expo. También Next 16.4.3 tenía fallas moderadas.

Qué corregí (PR #108):

- Subí Next y `eslint-config-next` a 16.4.5.
- Quité `@nestjs/mau`, que no usamos porque desplegamos en Railway.
- Fijé versiones parcheadas de las dependencias indirectas en `pnpm-workspace.yaml` (`cross-spawn`, `ws`, `node-forge`, `minimatch`, `terser`, `glob` y `zod` 4), sin saltar de versión mayor.
- Quedan 3: 1 alta (`zod` 3 dentro del CLI de Expo) y 2 moderadas (`glob` en el mismo CLI). Solo corren en la computadora de desarrollo para compilar la app, no llegan a producción, y no hay versión parcheada compatible. Ninguna es crítica.
