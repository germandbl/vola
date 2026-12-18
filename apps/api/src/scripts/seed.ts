import { existsSync } from 'node:fs';
import { OrganizationType } from '@vola/shared';
import { createDatabase, type Database } from '../database/database.module.js';
import { organizations } from '../organizations/organizations.schema.js';
import {
  PLATFORM_DRIVERS_MERCHANT_NAMES,
  SEED_ORGANIZATIONS,
} from './seed-data.js';
import {
  assignDrivers,
  createSeedContext,
  requireId,
  seedOrganization,
} from './seed-helpers.js';

// Contraseña compartida solo para desarrollo, para poder entrar con cualquier usuario sembrado.
const DEVELOPMENT_PASSWORD = 'Volando2026';

async function assertDatabaseIsEmpty(database: Database): Promise<void> {
  const organizationCount = await database.$count(organizations);
  if (organizationCount > 0) {
    throw new Error(
      'The database already has organizations. The seed only runs on an empty development database.',
    );
  }
}

async function seed(database: Database): Promise<void> {
  await assertDatabaseIsEmpty(database);
  const context = await createSeedContext(database, DEVELOPMENT_PASSWORD);
  const organizationIds = new Map<string, number>();
  let platformDriverIds: number[] = [];

  for (const seedOrganizationData of SEED_ORGANIZATIONS) {
    const { organizationId, driverIds } = await seedOrganization(
      context,
      seedOrganizationData,
    );
    organizationIds.set(seedOrganizationData.name, organizationId);
    if (seedOrganizationData.type === OrganizationType.Platform) {
      platformDriverIds = driverIds;
      continue;
    }
    // Los motoristas propios de un comercio solo trabajan para ese comercio.
    await assignDrivers(database, driverIds, [organizationId]);
  }

  const platformDriversOrganizationIds = PLATFORM_DRIVERS_MERCHANT_NAMES.map(
    (name) => requireId(organizationIds, name),
  );
  await assignDrivers(
    database,
    platformDriverIds,
    platformDriversOrganizationIds,
  );
}

if (process.env.NODE_ENV === 'production') {
  throw new Error(
    'The seed is for development only and does not run in production.',
  );
}
if (existsSync('.env')) {
  process.loadEnvFile();
}

const database = createDatabase();
try {
  await seed(database);
  process.stdout.write(
    `Seed completed. Every user's password is ${DEVELOPMENT_PASSWORD}\n`,
  );
} finally {
  await database.$client.end();
}
