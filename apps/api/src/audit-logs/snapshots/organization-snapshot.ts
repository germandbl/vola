import type { AuditSnapshot } from '@vola/shared';
import { eq } from 'drizzle-orm';
import { countries } from '../../countries/countries.schema.js';
import type { Database } from '../../database/database.module.js';
import { organizations } from '../../organizations/organizations.schema.js';

export async function loadOrganizationSnapshot(
  database: Database,
  organizationId: number,
): Promise<AuditSnapshot | null> {
  const [organization] = await database
    .select({ name: organizations.name, country: countries.name })
    .from(organizations)
    .leftJoin(countries, eq(organizations.countryId, countries.id))
    .where(eq(organizations.id, organizationId));
  if (!organization) return null;
  return { name: organization.name, country: organization.country ?? '—' };
}
