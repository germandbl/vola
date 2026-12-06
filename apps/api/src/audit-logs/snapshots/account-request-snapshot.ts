import {
  ACCOUNT_REQUEST_STATUS_LABEL,
  ACCOUNT_REQUEST_TYPE_LABEL,
  type AuditSnapshot,
} from '@vola/shared';
import { eq } from 'drizzle-orm';
import { accountRequests } from '../../account-requests/account-requests.schema.js';
import { countries } from '../../countries/countries.schema.js';
import type { Database } from '../../database/database.module.js';

export async function loadAccountRequestSnapshot(
  database: Database,
  requestId: number,
): Promise<AuditSnapshot | null> {
  const [request] = await database
    .select({
      code: accountRequests.code,
      type: accountRequests.type,
      status: accountRequests.status,
      name: accountRequests.name,
      email: accountRequests.email,
      phoneNumber: accountRequests.phoneNumber,
      businessName: accountRequests.businessName,
      country: countries.name,
      rejectionReason: accountRequests.rejectionReason,
    })
    .from(accountRequests)
    .leftJoin(countries, eq(accountRequests.countryId, countries.id))
    .where(eq(accountRequests.id, requestId));
  if (!request) return null;
  return {
    code: request.code,
    type: ACCOUNT_REQUEST_TYPE_LABEL[request.type],
    status: ACCOUNT_REQUEST_STATUS_LABEL[request.status],
    name: request.name,
    email: request.email,
    phoneNumber: request.phoneNumber,
    businessName: request.businessName ?? '—',
    country: request.country ?? '—',
    rejectionReason: request.rejectionReason ?? '—',
  };
}
