import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Client } from 'pg';

const QUERY_PATH = 'db-export.sql';
const OUTPUT_PATH = '../../docs/db-export.json';
const JSON_INDENT = 2;

if (existsSync('.env')) {
  process.loadEnvFile();
}

async function exportSchema(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not defined. Add it to apps/api/.env');
  }
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    const result = await client.query<{ json_build_object: unknown }>(
      readFileSync(QUERY_PATH, 'utf8'),
    );
    const schema = result.rows[0].json_build_object;
    writeFileSync(OUTPUT_PATH, `${JSON.stringify(schema, null, JSON_INDENT)}\n`);
  } finally {
    await client.end();
  }
}

await exportSchema();
