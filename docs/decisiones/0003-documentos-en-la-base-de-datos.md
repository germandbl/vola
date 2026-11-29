# 0003. Documentos de las solicitudes guardados en la base de datos

Fecha: semana 7.

Estado: reemplazada por [0004](0004-documentos-en-s3.md).

## Contexto

Quien pide una cuenta de motorista sube su documento de identidad y su licencia, y el superadmin los revisa antes de aprobar. Es la primera vez que la plataforma recibe archivos. Hoy no hay ningún almacenamiento de archivos configurado: la API y PostgreSQL están en Railway y la web en Vercel. Se esperan pocas solicitudes por semana y cada documento es una foto o un PDF.

## Decisión

- Los documentos se guardan en PostgreSQL, en la tabla `account_request_documents`, en una columna `bytea`, con el nombre, el tipo y el tamaño del archivo.
- Solo se aceptan PDF, JPG y PNG de hasta 2 MB. La regla está en `packages/shared` (`findDocumentError`) y la usan la web antes de enviar y la API al recibir; la base también la revisa con CHECK.
- La web los envía por una server action que los reenvía a la API como `multipart/form-data`. El superadmin los ve a través de una ruta de la web que los pide a la API con su sesión.

## Alternativas

- **Un bucket de archivos (S3, R2 o el almacenamiento de Railway)**: es lo correcto cuando hay muchos archivos o archivos grandes, pero suma un servicio, credenciales y URLs firmadas para que los documentos no queden públicos. Para unas pocas solicitudes no se justifica todavía.
- **Guardar los archivos en el disco del contenedor de la API**: Railway los pierde en cada despliegue.
- **Subir directo del navegador a la API**: evitaría el límite de 4.5 MB por pedido de Vercel, pero obliga a exponer la URL de la API y configurar CORS.

## Consecuencias

- No hay un servicio más que mantener, y el documento se borra junto con su solicitud.
- Los respaldos de la base incluyen los documentos.
- El límite de 2 MB por archivo viene de Vercel: dos documentos más el formulario tienen que caber en 4.5 MB. Una foto de celular puede pesar más, así que la persona tiene que mandarla más liviana.
- Si las solicitudes crecen mucho o se suben archivos más grandes, habrá que mover los documentos a un bucket. Solo cambian `account_request_documents` y los dos lugares que leen y escriben el archivo.
