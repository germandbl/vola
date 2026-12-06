import "server-only";
import {
  branchReportSchema,
  dashboardSchema,
  driverReportSchema,
  type BranchReport,
  type Dashboard,
  type DriverReport,
  type ReportQuery,
  auditLogSummarySchema,
  auditLogDetailSchema,
  type AuditLogDetail,
  type AuditLogListQuery,
  type AuditLogSummary,
  type InvoiceOrder,
  invoiceOrderSchema,
  accountRequestDetailSchema,
  accountRequestSummarySchema,
  type AccountRequestDetail,
  type AccountRequestSummary,
  branchSchema,
  cashSettlementSchema,
  cashWithPlatformSchema,
  pendingDriverCashSchema,
  pendingInvoiceSchema,
  pendingSoftwareInvoiceSchema,
  softwareContractSettingSchema,
  pendingMerchantCashSchema,
  branchSummarySchema,
  countrySchema,
  deliveryFeeBasisSettingSchema,
  deliveryFeeRateSchema,
  driverMerchantSchema,
  driverOwnerSchema,
  driverSummarySchema,
  invoiceDetailSchema,
  invoiceSummarySchema,
  merchantSchema,
  operationMapSchema,
  orderBranchOptionSchema,
  orderCountFeeRateSchema,
  orderSummarySchema,
  organizationSchema,
  userSummarySchema,
  type Branch,
  type BranchSummary,
  type Country,
  type DeliveryFeeBasisSetting,
  type DeliveryFeeRate,
  type DriverMerchant,
  type DriverOwner,
  type DriverSummary,
  type InvoiceDetail,
  type InvoiceSummary,
  type Merchant,
  type OrderBranchOption,
  type OrderCountFeeRate,
  type OrderSummary,
  type Organization,
  type CashSettlement,
  type OperationMap,
  type OrderListQuery,
  type OrganizationListQuery,
  type UserListQuery,
  type DriverListQuery,
  type SettlementHistoryQuery,
  type InvoiceListQuery,
  type AccountRequestListQuery,
  type CashWithPlatform,
  type Paginated,
  type PendingDriverCash,
  type PendingInvoice,
  type PendingSoftwareInvoice,
  type SoftwareContractSetting,
  type PendingMerchantCash,
  type UserSummary,
} from "@vola/shared";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { z, type ZodType } from "zod";
import { fetchWithSession } from "./api-fetch";
import { toQueryString } from "./list-query";

const HTTP_UNAUTHORIZED = 401;
const HTTP_FORBIDDEN = 403;
const HTTP_NOT_FOUND = 404;

function paginatedSchema<T>(itemSchema: ZodType<T>): ZodType<Paginated<T>> {
  return z.object({
    items: z.array(itemSchema),
    page: z.number(),
    pageSize: z.number(),
    totalItems: z.number(),
    totalPages: z.number(),
  });
}

async function getFromApi<T>(path: string, schema: ZodType<T>): Promise<T> {
  const response = await fetchWithSession(path);
  if (response.status === HTTP_UNAUTHORIZED) redirect("/login");
  // No revelamos si una organización existe a quien no tiene acceso a ella.
  if (response.status === HTTP_FORBIDDEN) notFound();
  if (response.status === HTTP_NOT_FOUND) notFound();
  if (!response.ok) {
    throw new Error(`GET ${path} failed with status ${response.status}`);
  }
  return schema.parse(await response.json());
}

export function getOrganizationsPage(
  query: OrganizationListQuery,
): Promise<Paginated<Organization>> {
  return getFromApi(
    `/organizations?${toQueryString(query)}`,
    paginatedSchema(organizationSchema),
  );
}

// El layout de pestañas y cada pestaña piden la misma organización; cache evita repetir la llamada en un mismo render.
export const getOrganization = cache((organizationId: number): Promise<Organization> => {
  return getFromApi(`/organizations/${organizationId}`, organizationSchema);
});

export function getOrganizationUsersPage(
  organizationId: number,
  query: UserListQuery,
): Promise<Paginated<UserSummary>> {
  return getFromApi(
    `/organizations/${organizationId}/users?${toQueryString(query)}`,
    paginatedSchema(userSummarySchema),
  );
}

export function getMerchantsPage(organizationId: number, page: number): Promise<Paginated<Merchant>> {
  return getFromApi(
    `/organizations/${organizationId}/merchants?${toQueryString({ page })}`,
    paginatedSchema(merchantSchema),
  );
}

export const getMerchant = cache((merchantId: number): Promise<Merchant> => {
  return getFromApi(`/merchants/${merchantId}`, merchantSchema);
});

export function getBranchesPage(merchantId: number, page: number): Promise<Paginated<BranchSummary>> {
  return getFromApi(
    `/merchants/${merchantId}/branches?${toQueryString({ page })}`,
    paginatedSchema(branchSummarySchema),
  );
}

export function getBranch(branchId: number): Promise<Branch> {
  return getFromApi(`/branches/${branchId}`, branchSchema);
}

export function getDeliveryFeeRate(merchantId: number): Promise<DeliveryFeeRate> {
  return getFromApi(
    `/merchants/${merchantId}/delivery-fee-rate`,
    deliveryFeeRateSchema,
  );
}

export function getOrderCountFeeRate(merchantId: number): Promise<OrderCountFeeRate> {
  return getFromApi(
    `/merchants/${merchantId}/order-count-fee-rate`,
    orderCountFeeRateSchema,
  );
}

export function getDeliveryFeeBasis(merchantId: number): Promise<DeliveryFeeBasisSetting> {
  return getFromApi(
    `/merchants/${merchantId}/delivery-fee-basis`,
    deliveryFeeBasisSettingSchema,
  );
}

export function getCountries(): Promise<Country[]> {
  return getFromApi("/countries", z.array(countrySchema));
}

export async function getOrganizationMerchant(
  organizationId: number,
  merchantId: number,
): Promise<{ organization: Organization; merchant: Merchant }> {
  const [organization, merchant] = await Promise.all([
    getOrganization(organizationId),
    getMerchant(merchantId),
  ]);
  // La URL trae los dos ids; si el comercio es de otra organización, la ruta no existe.
  if (merchant.organizationId !== organization.id) notFound();
  return { organization, merchant };
}

export function getOrdersPage(query: OrderListQuery): Promise<Paginated<OrderSummary>> {
  return getFromApi(`/orders?${toQueryString(query)}`, paginatedSchema(orderSummarySchema));
}

export function getOrderBranchOptions(): Promise<OrderBranchOption[]> {
  return getFromApi("/orders/branch-options", z.array(orderBranchOptionSchema));
}

export function getDriversPage(query: DriverListQuery): Promise<Paginated<DriverSummary>> {
  return getFromApi(`/drivers?${toQueryString(query)}`, paginatedSchema(driverSummarySchema));
}

export function getDriver(driverId: number): Promise<DriverSummary> {
  return getFromApi(`/drivers/${driverId}`, driverSummarySchema);
}

export function getDriverMerchantOptions(): Promise<DriverMerchant[]> {
  return getFromApi("/drivers/merchant-options", z.array(driverMerchantSchema));
}

export function getDriverOwnerOptions(): Promise<DriverOwner[]> {
  return getFromApi("/drivers/owner-options", z.array(driverOwnerSchema));
}

export function getPendingDriverCashPage(page: number): Promise<Paginated<PendingDriverCash>> {
  return getFromApi(
    `/settlements/drivers?${toQueryString({ page })}`,
    paginatedSchema(pendingDriverCashSchema),
  );
}

export function getPendingMerchantCashPage(page: number): Promise<Paginated<PendingMerchantCash>> {
  return getFromApi(
    `/settlements/merchants?${toQueryString({ page })}`,
    paginatedSchema(pendingMerchantCashSchema),
  );
}

export function getCashWithPlatform(): Promise<CashWithPlatform> {
  return getFromApi("/settlements/cash-with-platform", cashWithPlatformSchema);
}

export function getSettlementHistory(
  query: SettlementHistoryQuery,
): Promise<Paginated<CashSettlement>> {
  return getFromApi(
    `/settlements/history?${toQueryString(query)}`,
    paginatedSchema(cashSettlementSchema),
  );
}

export function getPendingInvoicesPage(page: number): Promise<Paginated<PendingInvoice>> {
  return getFromApi(`/invoices/pending?${toQueryString({ page })}`, paginatedSchema(pendingInvoiceSchema));
}

export function getPendingSoftwareInvoicesPage(page: number): Promise<Paginated<PendingSoftwareInvoice>> {
  return getFromApi(
    `/invoices/software/pending?${toQueryString({ page })}`,
    paginatedSchema(pendingSoftwareInvoiceSchema),
  );
}

export function getInvoicesPage(query: InvoiceListQuery): Promise<Paginated<InvoiceSummary>> {
  return getFromApi(`/invoices?${toQueryString(query)}`, paginatedSchema(invoiceSummarySchema));
}

export function getInvoice(invoiceId: number): Promise<InvoiceDetail> {
  return getFromApi(`/invoices/${invoiceId}`, invoiceDetailSchema);
}

export function getInvoiceOrdersPage(invoiceId: number, page: number): Promise<Paginated<InvoiceOrder>> {
  return getFromApi(
    `/invoices/${invoiceId}/orders?${toQueryString({ page })}`,
    paginatedSchema(invoiceOrderSchema),
  );
}

export function getSoftwareContract(organizationId: number): Promise<SoftwareContractSetting> {
  return getFromApi(`/organizations/${organizationId}/software-contract`, softwareContractSettingSchema);
}

export function getOperationMap(): Promise<OperationMap> {
  return getFromApi("/operation-map", operationMapSchema);
}

export function getAccountRequestsPage(
  query: AccountRequestListQuery,
): Promise<Paginated<AccountRequestSummary>> {
  return getFromApi(
    `/account-requests?${toQueryString(query)}`,
    paginatedSchema(accountRequestSummarySchema),
  );
}

export function getAccountRequest(requestId: number): Promise<AccountRequestDetail> {
  return getFromApi(`/account-requests/${requestId}`, accountRequestDetailSchema);
}

export function getAuditLogsPage(query: AuditLogListQuery): Promise<Paginated<AuditLogSummary>> {
  return getFromApi(`/audit-logs?${toQueryString(query)}`, paginatedSchema(auditLogSummarySchema));
}

export function getAuditLog(auditLogId: number): Promise<AuditLogDetail> {
  return getFromApi(`/audit-logs/${auditLogId}`, auditLogDetailSchema);
}

export function getDashboard(): Promise<Dashboard> {
  return getFromApi("/reports/dashboard", dashboardSchema);
}

export function getBranchReport(query: ReportQuery): Promise<BranchReport> {
  return getFromApi(`/reports/branches?${toQueryString(query)}`, branchReportSchema);
}

export function getDriverReport(query: ReportQuery): Promise<DriverReport> {
  return getFromApi(`/reports/drivers?${toQueryString(query)}`, driverReportSchema);
}
