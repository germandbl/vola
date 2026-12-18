import { existsSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { OrganizationType, RoleName } from '@vola/shared';
import { eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import {
  createDatabase,
  type Transaction,
} from '../database/database.module.js';
import { organizations } from '../organizations/organizations.schema.js';
import { users } from '../users/users.schema.js';
import {
  DEMO_MERCHANT_ORGANIZATION,
  DEMO_PLATFORM_USERS,
} from './demo-accounts-data.js';
import {
  assignDrivers,
  createSeedContext,
  insertDriver,
  insertUser,
  requireId,
  seedOrganization,
  type SeedContext,
} from './seed-helpers.js';

const MIN_PASSWORD_LENGTH = 8;

const argumentsSchema = z.object({
  password: z.string().min(MIN_PASSWORD_LENGTH),
});

const DEMO_EMAILS = [
  ...DEMO_PLATFORM_USERS,
  ...DEMO_MERCHANT_ORGANIZATION.users,
].map((user) => user.email);

async function assertDemoAccountsDoNotExist(
  transaction: Transaction,
): Promise<void> {
  const existingUsers = await transaction
    .select({ email: users.email })
    .from(users)
    .where(inArray(users.email, DEMO_EMAILS));
  if (existingUsers.length > 0) {
    const emails = existingUsers.map((user) => user.email).join(', ');
    throw new Error(`The demo accounts already exist: ${emails}`);
  }
}

async function findPlatformOrganizationId(
  transaction: Transaction,
): Promise<number> {
  const [platform] = await transaction
    .select({ id: organizations.id })
    .from(organizations)
    .where(eq(organizations.type, OrganizationType.Platform));
  if (!platform) {
    throw new Error(
      'The Volá! platform organization is missing; run db:create-superadmin first',
    );
  }
  return platform.id;
}

async function insertPlatformUsers(
  context: SeedContext,
  platformOrganizationId: number,
): Promise<number[]> {
  const driverIds: number[] = [];
  for (const demoUser of DEMO_PLATFORM_USERS) {
    const userId = await insertUser(context, platformOrganizationId, demoUser);
    if (demoUser.role !== RoleName.Driver) continue;
    const countryId = requireId(context.countryIds, demoUser.countryCode ?? '');
    driverIds.push(await insertDriver(context, userId, countryId));
  }
  return driverIds;
}

async function createDemoAccounts(
  transaction: Transaction,
  password: string,
): Promise<void> {
  await assertDemoAccountsDoNotExist(transaction);
  const context = await createSeedContext(transaction, password);
  const platformOrganizationId = await findPlatformOrganizationId(transaction);
  const driverIds = await insertPlatformUsers(context, platformOrganizationId);
  const { organizationId } = await seedOrganization(
    context,
    DEMO_MERCHANT_ORGANIZATION,
  );
  await assignDrivers(transaction, driverIds, [organizationId]);
}

if (existsSync('.env')) {
  process.loadEnvFile();
}

const { values } = parseArgs({ options: { password: { type: 'string' } } });
const { password } = argumentsSchema.parse(values);
const database = createDatabase();

try {
  // Todo o nada: si algo falla, no quedan cuentas sueltas en producción.
  await database.transaction((transaction) =>
    createDemoAccounts(transaction, password),
  );
  process.stdout.write(`Demo accounts created:\n${DEMO_EMAILS.join('\n')}\n`);
} finally {
  await database.$client.end();
}
