# 0004. Documentos de las solicitudes guardados en S3

Fecha: semana 7. Reemplaza a [0003](0003-documentos-en-la-base-de-datos.md).

## Contexto

Los documentos de identidad y las licencias de los motoristas se guardaban en PostgreSQL. Cada solicitud suma hasta 4 MB a la base y a sus respaldos, y la base no es el lugar para guardar archivos. Son datos personales: solo el superadmin los puede ver.

## Decisión

- Los archivos van en un bucket privado de S3 (us-east-2), bajo `account-requests/<código de la solicitud>/`: `vola-project` en producción y `vola-project-dev` en desarrollo, igual que hay una base para cada uno. Así las pruebas a mano no mezclan archivos con los documentos reales ni pueden borrarlos. Los dos buckets bloquean todo acceso público.
- En `account_request_documents` queda la ruta del archivo en el bucket (`storage_key`), con su nombre, tipo y tamaño. No se guarda una URL: con el bucket privado, una URL fija no sirve, y una pública no se podría revocar.
- Para abrir un documento, la API revisa que quien lo pide sea superadmin y devuelve una URL firmada que vence a los 5 minutos. La web redirige al navegador a esa URL.
- La API sube los archivos antes de guardar la solicitud. Si falla una subida o el guardado en la base, borra lo que ya había subido.
- La API usa un solo usuario IAM para los dos buckets, que solo puede subir, leer y borrar dentro de `account-requests/`. El bucket lo elige `S3_BUCKET`. Las credenciales están en las variables de Railway y en el `.env` local, nunca en el repositorio.

## Alternativas

- **Seguir en PostgreSQL** (decisión 0003): no suma servicios, pero la base crece con cada motorista.
- **Bucket público con la URL en la base**: más simple, pero cualquiera con la URL vería el documento.
- **Subir directo del navegador a S3 con una URL firmada**: evitaría que los archivos pasen por Vercel y permitiría archivos de más de 2 MB, pero obliga a configurar CORS y a limpiar archivos de solicitudes que nunca se envían. Queda para cuando el límite moleste.

## Consecuencias

- La base guarda solo texto; los archivos no entran en sus respaldos.
- Hay un servicio más con credenciales que cuidar. Como el usuario IAM es el mismo, las credenciales del `.env` local también abren el bucket de producción: si se filtran, hay que rotarlas en AWS, en Railway y en el `.env`.
- El límite de 2 MB por archivo sigue, porque los archivos todavía pasan por Vercel.
- Al borrar una solicitud se borra la fila del documento, pero no el archivo del bucket. Hoy no hay forma de borrar solicitudes, así que no pasa.
- Las pruebas usan un bucket en memoria; la subida real se prueba a mano.
