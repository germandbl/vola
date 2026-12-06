import { AuditAction, type AuditSnapshot } from '@vola/shared';
import type { Database } from '../../database/database.module.js';
import { loadAccountRequestSnapshot } from './account-request-snapshot.js';
import { loadBranchSnapshot } from './branch-snapshot.js';
import { loadDriverSnapshot } from './driver-snapshot.js';
import { loadInvoiceSnapshot } from './invoice-snapshot.js';
import { loadMerchantSnapshot } from './merchant-snapshot.js';
import { loadOrderSnapshot } from './order-snapshot.js';
import { loadOrganizationSnapshot } from './organization-snapshot.js';
import { loadSoftwareContractSnapshot } from './software-contract-snapshot.js';
import { loadUserSnapshot } from './user-snapshot.js';

type SnapshotLoader = (
  database: Database,
  id: number,
) => Promise<AuditSnapshot | null>;

// Lo que cambia una acción: una cosa que la ruta nombra (:orderId) o la que se acaba de crear (el id de la respuesta).
export interface AuditSubject {
  loadSnapshot: SnapshotLoader;
  idSource: { routeParam: string } | 'response';
}

function fromRouteParam(
  loadSnapshot: SnapshotLoader,
  routeParam: string,
): AuditSubject {
  return { loadSnapshot, idSource: { routeParam } };
}

function fromResponse(loadSnapshot: SnapshotLoader): AuditSubject {
  return { loadSnapshot, idSource: 'response' };
}

// Las acciones que no están acá (iniciar sesión, liquidar, generar facturas) no guardan antes y después.
export const AUDIT_SUBJECTS: Partial<Record<AuditAction, AuditSubject>> = {
  [AuditAction.CreateOrganization]: fromResponse(loadOrganizationSnapshot),
  [AuditAction.UpdateOrganization]: fromRouteParam(
    loadOrganizationSnapshot,
    'organizationId',
  ),
  [AuditAction.UpdateUserPermissions]: fromRouteParam(
    loadUserSnapshot,
    'userId',
  ),
  [AuditAction.SaveSoftwareContract]: fromRouteParam(
    loadSoftwareContractSnapshot,
    'organizationId',
  ),
  [AuditAction.CreateMerchant]: fromResponse(loadMerchantSnapshot),
  [AuditAction.UpdateMerchant]: fromRouteParam(
    loadMerchantSnapshot,
    'merchantId',
  ),
  [AuditAction.SaveDeliveryFeeRate]: fromRouteParam(
    loadMerchantSnapshot,
    'merchantId',
  ),
  [AuditAction.SaveOrderCountFeeRate]: fromRouteParam(
    loadMerchantSnapshot,
    'merchantId',
  ),
  [AuditAction.SaveDeliveryFeeBasis]: fromRouteParam(
    loadMerchantSnapshot,
    'merchantId',
  ),
  [AuditAction.CreateBranch]: fromResponse(loadBranchSnapshot),
  [AuditAction.UpdateBranch]: fromRouteParam(loadBranchSnapshot, 'branchId'),
  [AuditAction.CreateDriver]: fromResponse(loadDriverSnapshot),
  [AuditAction.UpdateDriverMerchants]: fromRouteParam(
    loadDriverSnapshot,
    'driverId',
  ),
  [AuditAction.CreateOrder]: fromResponse(loadOrderSnapshot),
  [AuditAction.AssignDriver]: fromRouteParam(loadOrderSnapshot, 'orderId'),
  [AuditAction.ReassignDriver]: fromRouteParam(loadOrderSnapshot, 'orderId'),
  [AuditAction.ReleaseDriver]: fromRouteParam(loadOrderSnapshot, 'orderId'),
  [AuditAction.ChangeOrderStatus]: fromRouteParam(loadOrderSnapshot, 'orderId'),
  [AuditAction.ChangeOrderPreparation]: fromRouteParam(
    loadOrderSnapshot,
    'orderId',
  ),
  [AuditAction.CompleteOrder]: fromRouteParam(loadOrderSnapshot, 'orderId'),
  [AuditAction.CancelOrder]: fromRouteParam(loadOrderSnapshot, 'orderId'),
  [AuditAction.MarkInvoicePaid]: fromRouteParam(
    loadInvoiceSnapshot,
    'invoiceId',
  ),
  [AuditAction.ApproveAccountRequest]: fromRouteParam(
    loadAccountRequestSnapshot,
    'requestId',
  ),
  [AuditAction.RejectAccountRequest]: fromRouteParam(
    loadAccountRequestSnapshot,
    'requestId',
  ),
};

function parseId(value: unknown): number | null {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

function readResponseId(responseBody: unknown): number | null {
  if (typeof responseBody !== 'object' || responseBody === null) return null;
  if (!('id' in responseBody)) return null;
  return parseId(responseBody.id);
}

// Antes de la acción no hay respuesta todavía: lo recién creado no tiene "antes".
export function findSubjectId(
  subject: AuditSubject,
  routeParams: Record<string, string>,
  responseBody?: unknown,
): number | null {
  if (subject.idSource === 'response') return readResponseId(responseBody);
  return parseId(routeParams[subject.idSource.routeParam]);
}
