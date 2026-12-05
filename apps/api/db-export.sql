-- Exporta el esquema de la base al formato que lee la plataforma del curso (docs/db-export.json).
-- Sin la tabla de sesiones: es del inicio de sesión, no del negocio.
-- No usamos políticas por fila: los permisos se revisan en el servidor (verificacion_path).
SELECT json_build_object(
  'generado_at', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
  'motor', 'postgres',
  'control_acceso', 'servidor',
  'verificacion_path', 'packages/shared/src/organization-access.ts',
  'tablas', json_agg(tabla ORDER BY tabla->>'nombre')
)
FROM (
  SELECT json_build_object(
    'nombre', tabla.relname,
    'filas', (xpath(
      '/row/total/text()',
      query_to_xml(format('SELECT count(*) AS total FROM public.%I', tabla.relname), false, true, '')
    ))[1]::text::bigint,
    'columnas', (
      SELECT json_agg(json_build_object(
        'nombre', columna.attname,
        'tipo', format_type(columna.atttypid, columna.atttypmod),
        'pk', EXISTS (
          SELECT 1 FROM pg_index indice
          WHERE indice.indrelid = tabla.oid
            AND indice.indisprimary
            AND columna.attnum = ANY (indice.indkey)
        ),
        'nulo', NOT columna.attnotnull
      ) ORDER BY columna.attnum)
      FROM pg_attribute columna
      WHERE columna.attrelid = tabla.oid AND columna.attnum > 0 AND NOT columna.attisdropped
    ),
    'indices', (
      SELECT COALESCE(json_agg(nombre_indice.relname ORDER BY nombre_indice.relname), '[]'::json)
      FROM pg_index indice
      JOIN pg_class nombre_indice ON nombre_indice.oid = indice.indexrelid
      WHERE indice.indrelid = tabla.oid
    ),
    'relaciones', (
      SELECT COALESCE(json_agg(json_build_object(
        'columna', columna.attname,
        'referencia', destino.relname || '.' || columna_destino.attname
      ) ORDER BY columna.attname), '[]'::json)
      FROM pg_constraint llave
      JOIN pg_attribute columna ON columna.attrelid = llave.conrelid AND columna.attnum = llave.conkey[1]
      JOIN pg_class destino ON destino.oid = llave.confrelid
      JOIN pg_attribute columna_destino ON columna_destino.attrelid = llave.confrelid AND columna_destino.attnum = llave.confkey[1]
      WHERE llave.conrelid = tabla.oid AND llave.contype = 'f'
    ),
    'politicas_rls', (
      SELECT COALESCE(json_agg(politica.polname), '[]'::json)
      FROM pg_policy politica
      WHERE politica.polrelid = tabla.oid
    )
  ) AS tabla
  FROM pg_class tabla
  JOIN pg_namespace esquema ON esquema.oid = tabla.relnamespace
  WHERE esquema.nspname = 'public'
    AND tabla.relkind = 'r'
    AND tabla.relname <> 'sessions'
) AS tablas;
