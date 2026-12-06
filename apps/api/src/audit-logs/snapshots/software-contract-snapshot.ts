import type { AuditSnapshot } from '@vola/shared';
import { eq } from 'drizzle-orm';
import type { Database } from '../../database/database.module.js';
import { softwareContracts } from '../../software-contracts/software-contracts.schema.js';
import { formatMoney } from './snapshot-format.js';

// Se busca por organización: cada cliente tiene un solo contrato y la ruta trae su organizationId.
export async function loadSoftwareContractSnapshot(
  database: Database,
  organizationId: number,
): Promise<AuditSnapshot | null> {
  const [contract] = await database
    .select()
    .from(softwareContracts)
    .where(eq(softwareContracts.organizationId, organizationId));
  if (!contract) return null;
  return {
    currency: contract.currency,
    startsOn: contract.startsOn,
    monthlyFee: formatMoney(contract.monthlyFee, contract.currency),
    includedOrders: String(contract.includedOrders),
    extraOrderFee: formatMoney(contract.extraOrderFee, contract.currency),
  };
}
