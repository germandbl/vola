import type { AuditSnapshot } from '@vola/shared';
import { asc, eq } from 'drizzle-orm';
import { countries } from '../../countries/countries.schema.js';
import type { Database } from '../../database/database.module.js';
import {
  driverMerchantAssignments,
  drivers,
} from '../../drivers/drivers.schema.js';
import { merchants } from '../../merchants/merchants.schema.js';
import { organizations } from '../../organizations/organizations.schema.js';
import { users } from '../../users/users.schema.js';
import { joinList } from './snapshot-format.js';

export async function loadDriverSnapshot(
  database: Database,
  driverId: number,
): Promise<AuditSnapshot | null> {
  const [driver] = await database
    .select({
      name: users.name,
      email: users.email,
      phoneNumber: users.phoneNumber,
      organization: organizations.name,
      country: countries.name,
    })
    .from(drivers)
    .innerJoin(users, eq(drivers.userId, users.id))
    .innerJoin(organizations, eq(users.organizationId, organizations.id))
    .innerJoin(countries, eq(drivers.countryId, countries.id))
    .where(eq(drivers.id, driverId));
  if (!driver) return null;
  const assignedMerchants = await database
    .select({ name: merchants.name })
    .from(driverMerchantAssignments)
    .innerJoin(
      merchants,
      eq(driverMerchantAssignments.merchantId, merchants.id),
    )
    .where(eq(driverMerchantAssignments.driverId, driverId))
    .orderBy(asc(merchants.name));
  return {
    ...driver,
    merchants: joinList(assignedMerchants.map((merchant) => merchant.name)),
  };
}
