import {
  DAYS_OF_WEEK,
  DAY_OF_WEEK_LABEL,
  type AuditSnapshot,
} from '@vola/shared';
import { eq } from 'drizzle-orm';
import {
  branchOpeningHours,
  branches,
} from '../../branches/branches.schema.js';
import type { Database } from '../../database/database.module.js';
import { merchants } from '../../merchants/merchants.schema.js';
import { joinList } from './snapshot-format.js';

const HOUR_AND_MINUTES_LENGTH = 'HH:MM'.length;

type OpeningHoursRow = typeof branchOpeningHours.$inferSelect;

function describeDay(hours: OpeningHoursRow): string {
  const day = DAY_OF_WEEK_LABEL[hours.day];
  if (!hours.isOpen || !hours.opensAt || !hours.closesAt)
    return `${day} cerrado`;
  const opensAt = hours.opensAt.slice(0, HOUR_AND_MINUTES_LENGTH);
  const closesAt = hours.closesAt.slice(0, HOUR_AND_MINUTES_LENGTH);
  return `${day} ${opensAt}–${closesAt}`;
}

function describeOpeningHours(rows: OpeningHoursRow[]): string {
  const sortedRows = [...rows].sort(
    (first, second) =>
      DAYS_OF_WEEK.indexOf(first.day) - DAYS_OF_WEEK.indexOf(second.day),
  );
  return joinList(sortedRows.map(describeDay));
}

export async function loadBranchSnapshot(
  database: Database,
  branchId: number,
): Promise<AuditSnapshot | null> {
  const [branch] = await database
    .select({
      name: branches.name,
      merchant: merchants.name,
      address: branches.address,
    })
    .from(branches)
    .innerJoin(merchants, eq(branches.merchantId, merchants.id))
    .where(eq(branches.id, branchId));
  if (!branch) return null;
  const openingHours = await database
    .select()
    .from(branchOpeningHours)
    .where(eq(branchOpeningHours.branchId, branchId));
  return {
    name: branch.name,
    merchant: branch.merchant,
    address: branch.address,
    openingHours: describeOpeningHours(openingHours),
  };
}
