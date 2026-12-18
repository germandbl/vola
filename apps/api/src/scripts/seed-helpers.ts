import { inArray } from 'drizzle-orm';
import {
  RoleName,
  type BranchForm,
  type DeliveryFeeRateForm,
  type OrderCountFeeRateForm,
} from '@vola/shared';
import { hashPassword } from '../auth/passwords.js';
import { branchOpeningHours, branches } from '../branches/branches.schema.js';
import { countries } from '../countries/countries.schema.js';
import {
  deliveryFeeRateRanges,
  deliveryFeeRates,
  orderCountFeeRanges,
} from '../delivery-fees/delivery-fees.schema.js';
import type { Database, Transaction } from '../database/database.module.js';
import {
  driverMerchantAssignments,
  drivers,
} from '../drivers/drivers.schema.js';
import { merchants } from '../merchants/merchants.schema.js';
import { organizations } from '../organizations/organizations.schema.js';
import { roles } from '../roles/roles.schema.js';
import { teamMembers, teams } from '../teams/teams.schema.js';
import { userPermissions, users } from '../users/users.schema.js';
import type { SeedMerchant, SeedOrganization, SeedUser } from './seed-data.js';

// El script de cuentas demo corre todo en una transacción; el seed usa la base directo.
type DatabaseOrTransaction = Database | Transaction;

export interface SeedContext {
  database: DatabaseOrTransaction;
  passwordHash: string;
  roleIds: Map<string, number>;
  countryIds: Map<string, number>;
}

function mapIdsByKey<T extends { id: number }>(
  rows: T[],
  getKey: (row: T) => string,
): Map<string, number> {
  return new Map(rows.map((row) => [getKey(row), row.id]));
}

export function requireId(ids: Map<string, number>, key: string): number {
  const id = ids.get(key);
  if (id === undefined) {
    throw new Error(`${key} is missing; run the database migrations first`);
  }
  return id;
}

async function insertTeams(
  context: SeedContext,
  organizationId: number,
  teamNames: string[],
): Promise<Map<string, number>> {
  const insertedTeams = await context.database
    .insert(teams)
    .values(teamNames.map((name) => ({ name, organizationId })))
    .returning({ id: teams.id, name: teams.name });
  return mapIdsByKey(insertedTeams, (team) => team.name);
}

export async function insertUser(
  context: SeedContext,
  organizationId: number,
  seedUser: SeedUser,
): Promise<number> {
  const [user] = await context.database
    .insert(users)
    .values({
      name: seedUser.name,
      email: seedUser.email,
      phoneNumber: seedUser.phoneNumber,
      passwordHash: context.passwordHash,
      roleId: requireId(context.roleIds, seedUser.role),
      organizationId,
    })
    .returning({ id: users.id });
  if (seedUser.permissions) {
    await context.database.insert(userPermissions).values(
      seedUser.permissions.map((permissionKey) => ({
        userId: user.id,
        permissionKey,
      })),
    );
  }
  return user.id;
}

export async function insertDriver(
  context: SeedContext,
  userId: number,
  countryId: number,
): Promise<number> {
  const [driver] = await context.database
    .insert(drivers)
    .values({ userId, countryId })
    .returning({ id: drivers.id });
  return driver.id;
}

async function insertDeliveryFeeRate(
  database: DatabaseOrTransaction,
  merchantId: number,
  deliveryFeeRate: DeliveryFeeRateForm,
): Promise<void> {
  const [rate] = await database
    .insert(deliveryFeeRates)
    .values({ merchantId, extraFeePerKm: deliveryFeeRate.extraFeePerKm })
    .returning({ id: deliveryFeeRates.id });
  await database
    .insert(deliveryFeeRateRanges)
    .values(
      deliveryFeeRate.ranges.map((range) => ({ rateId: rate.id, ...range })),
    );
}

async function insertOrderCountFeeRate(
  database: DatabaseOrTransaction,
  merchantId: number,
  orderCountFeeRate: OrderCountFeeRateForm,
): Promise<void> {
  await database
    .insert(orderCountFeeRanges)
    .values(
      orderCountFeeRate.ranges.map((range) => ({ merchantId, ...range })),
    );
}

async function insertBranch(
  database: DatabaseOrTransaction,
  merchantId: number,
  branchForm: BranchForm,
): Promise<void> {
  const { openingHours, ...branchData } = branchForm;
  const [branch] = await database
    .insert(branches)
    .values({ ...branchData, merchantId })
    .returning({ id: branches.id });
  await database
    .insert(branchOpeningHours)
    .values(openingHours.map((hours) => ({ ...hours, branchId: branch.id })));
}

async function insertMerchant(
  database: DatabaseOrTransaction,
  organizationId: number,
  seedMerchant: SeedMerchant,
): Promise<void> {
  const {
    deliveryFeeRate,
    orderCountFeeRate,
    branches: seedBranches = [],
    ...merchantData
  } = seedMerchant;
  const [merchant] = await database
    .insert(merchants)
    .values({ ...merchantData, organizationId })
    .returning({ id: merchants.id });
  if (deliveryFeeRate) {
    await insertDeliveryFeeRate(database, merchant.id, deliveryFeeRate);
  }
  if (orderCountFeeRate) {
    await insertOrderCountFeeRate(database, merchant.id, orderCountFeeRate);
  }
  for (const branchForm of seedBranches) {
    await insertBranch(database, merchant.id, branchForm);
  }
}

function findSeedCountryId(
  context: SeedContext,
  countryCode: string | null,
): number | null {
  if (!countryCode) return null;
  return requireId(context.countryIds, countryCode);
}

export async function seedOrganization(
  context: SeedContext,
  seedOrganization: SeedOrganization,
): Promise<{ organizationId: number; driverIds: number[] }> {
  const countryId = findSeedCountryId(context, seedOrganization.countryCode);
  const [organization] = await context.database
    .insert(organizations)
    .values({
      name: seedOrganization.name,
      type: seedOrganization.type,
      countryId,
    })
    .returning({ id: organizations.id });
  const teamIds = await insertTeams(
    context,
    organization.id,
    seedOrganization.teamNames,
  );
  for (const seedMerchant of seedOrganization.merchants) {
    await insertMerchant(context.database, organization.id, seedMerchant);
  }

  const driverIds: number[] = [];
  for (const seedUser of seedOrganization.users) {
    const userId = await insertUser(context, organization.id, seedUser);
    if (seedUser.teamName) {
      const teamId = requireId(teamIds, seedUser.teamName);
      await context.database.insert(teamMembers).values({ teamId, userId });
    }
    if (seedUser.role === RoleName.Driver) {
      const driverCountryId =
        findSeedCountryId(context, seedUser.countryCode ?? null) ?? countryId;
      if (!driverCountryId) {
        throw new Error(`Seed driver ${seedUser.email} has no country`);
      }
      driverIds.push(await insertDriver(context, userId, driverCountryId));
    }
  }
  return { organizationId: organization.id, driverIds };
}

// Cada motorista atiende a todos los comercios de las organizaciones que se le asignan.
export async function assignDrivers(
  database: DatabaseOrTransaction,
  driverIds: number[],
  organizationIds: number[],
): Promise<void> {
  const organizationMerchants = await database
    .select({ id: merchants.id })
    .from(merchants)
    .where(inArray(merchants.organizationId, organizationIds));
  const assignments = driverIds.flatMap((driverId) =>
    organizationMerchants.map((merchant) => ({
      driverId,
      merchantId: merchant.id,
    })),
  );
  if (assignments.length === 0) return;
  await database.insert(driverMerchantAssignments).values(assignments);
}

export async function createSeedContext(
  database: DatabaseOrTransaction,
  password: string,
): Promise<SeedContext> {
  const roleRows = await database.select().from(roles);
  const countryRows = await database.select().from(countries);
  return {
    database,
    passwordHash: await hashPassword(password),
    roleIds: mapIdsByKey(roleRows, (role) => role.name),
    countryIds: mapIdsByKey(countryRows, (country) => country.code),
  };
}
