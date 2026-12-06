import { DELIVERY_FEE_BASIS_LABEL, type AuditSnapshot } from '@vola/shared';
import { asc, eq } from 'drizzle-orm';
import { countries } from '../../countries/countries.schema.js';
import type { Database } from '../../database/database.module.js';
import {
  deliveryFeeRateRanges,
  deliveryFeeRates,
  orderCountFeeRanges,
} from '../../delivery-fees/delivery-fees.schema.js';
import { merchants } from '../../merchants/merchants.schema.js';
import { organizations } from '../../organizations/organizations.schema.js';
import { formatMoney, joinList } from './snapshot-format.js';

async function describeDeliveryFeeRate(
  database: Database,
  merchantId: number,
  currency: string | null,
): Promise<string> {
  const [rate] = await database
    .select()
    .from(deliveryFeeRates)
    .where(eq(deliveryFeeRates.merchantId, merchantId));
  if (!rate) return 'Sin tarifa';
  const ranges = await database
    .select()
    .from(deliveryFeeRateRanges)
    .where(eq(deliveryFeeRateRanges.rateId, rate.id))
    .orderBy(asc(deliveryFeeRateRanges.upToKm));
  const rangeTexts = ranges.map((range) => {
    const fee = formatMoney(range.fee, currency);
    if (range.upToKm === null) return `Más lejos: ${fee}`;
    return `Hasta ${range.upToKm} km: ${fee}`;
  });
  if (rate.extraFeePerKm === null) return joinList(rangeTexts);
  const extraFee = `Km extra: ${formatMoney(rate.extraFeePerKm, currency)}`;
  return joinList([...rangeTexts, extraFee]);
}

async function describeOrderCountFeeRate(
  database: Database,
  merchantId: number,
  currency: string | null,
): Promise<string> {
  const ranges = await database
    .select()
    .from(orderCountFeeRanges)
    .where(eq(orderCountFeeRanges.merchantId, merchantId))
    .orderBy(asc(orderCountFeeRanges.upToOrderCount));
  if (ranges.length === 0) return 'Sin tarifa';
  return joinList(
    ranges.map((range) => {
      const fee = formatMoney(range.fee, currency);
      if (range.upToOrderCount === null) return `Los demás pedidos: ${fee}`;
      return `Hasta el pedido ${range.upToOrderCount}: ${fee}`;
    }),
  );
}

// Incluye las tarifas porque cambiar la tarifa o la forma de cobro se audita como un cambio del comercio.
export async function loadMerchantSnapshot(
  database: Database,
  merchantId: number,
): Promise<AuditSnapshot | null> {
  const [merchant] = await database
    .select({
      name: merchants.name,
      organization: organizations.name,
      contactName: merchants.contactName,
      contactEmail: merchants.contactEmail,
      contactPhone: merchants.contactPhone,
      deliveryFeeBasis: merchants.deliveryFeeBasis,
      currency: countries.currency,
    })
    .from(merchants)
    .innerJoin(organizations, eq(merchants.organizationId, organizations.id))
    .leftJoin(countries, eq(organizations.countryId, countries.id))
    .where(eq(merchants.id, merchantId));
  if (!merchant) return null;
  const { currency } = merchant;
  return {
    name: merchant.name,
    organization: merchant.organization,
    contactName: merchant.contactName,
    contactEmail: merchant.contactEmail,
    contactPhone: merchant.contactPhone,
    deliveryFeeBasis: merchant.deliveryFeeBasis
      ? DELIVERY_FEE_BASIS_LABEL[merchant.deliveryFeeBasis]
      : 'Sin definir',
    deliveryFeeRate: await describeDeliveryFeeRate(
      database,
      merchantId,
      currency,
    ),
    orderCountFeeRate: await describeOrderCountFeeRate(
      database,
      merchantId,
      currency,
    ),
  };
}
