import { INestApplication } from '@nestjs/common';
import {
  AuditAction,
  PaymentMethod,
  RoleName,
  type AuditLogDetail,
} from '@vola/shared';
import request from 'supertest';
import { App } from 'supertest/types.js';
import {
  createMerchantWithBranch,
  createOrder,
  sendAs,
  type MerchantSetup,
} from './support/delivery-setup.js';
import {
  SUPERADMIN_EMAIL,
  TEST_PASSWORD,
  createSuperadmin,
  createTestApp,
  logIn,
  resetDatabase,
} from './support/test-app.js';

interface AuditLogRow {
  id: number;
  action: string;
  statusCode: number;
  userEmail: string | null;
  organizationName: string | null;
  details: Record<string, string>;
}

describe('Audit log (integration)', () => {
  let app: INestApplication<App>;
  let superadminToken: string;
  let ownMerchant: MerchantSetup;
  let otherMerchant: MerchantSetup;
  let administratorToken: string;
  let administratorEmail: string;

  async function findLogs(token: string, query = ''): Promise<AuditLogRow[]> {
    const response = await sendAs(app, token).get(`/audit-logs${query}`).expect(200);
    return response.body.items as AuditLogRow[];
  }

  beforeAll(async () => {
    app = await createTestApp();
    await resetDatabase(app);
    await createSuperadmin(app);
    superadminToken = await logIn(app, SUPERADMIN_EMAIL);
    ownMerchant = await createMerchantWithBranch(app, superadminToken, 'Baleadas Doña Tere');
    otherMerchant = await createMerchantWithBranch(app, superadminToken, 'Pupusería La Ceiba');
    administratorEmail = `admin-${ownMerchant.organizationId}@vola.test`;
    await sendAs(app, superadminToken)
      .post(`/organizations/${ownMerchant.organizationId}/users`)
      .send({
        name: 'Teresa Flores',
        email: administratorEmail,
        phoneNumber: '+50466665555',
        password: TEST_PASSWORD,
        role: RoleName.Administrator,
      })
      .expect(201);
    administratorToken = await logIn(app, administratorEmail);
  });

  afterAll(async () => {
    await app.close();
  });

  it('records who created an order and in which organization', async () => {
    const orderId = await createOrder(app, administratorToken, {
      branchId: ownMerchant.branchId,
      paymentMethod: PaymentMethod.Cash,
    });
    const logs = await findLogs(superadminToken, `?action=${encodeURIComponent(AuditAction.CreateOrder)}`);
    expect(logs[0]).toMatchObject({
      action: AuditAction.CreateOrder,
      statusCode: 201,
      userEmail: administratorEmail,
      organizationName: 'Baleadas Doña Tere',
    });
    expect(orderId).toBeGreaterThan(0);
  });

  it('records a denied attempt to act on another organization', async () => {
    await sendAs(app, administratorToken)
      .post(`/organizations/${otherMerchant.organizationId}/users`)
      .send({
        name: 'Intruso',
        email: 'intruso@vola.test',
        phoneNumber: '+50466665555',
        password: TEST_PASSWORD,
        role: RoleName.Agent,
      })
      .expect(403);
    const logs = await findLogs(superadminToken, `?action=${encodeURIComponent(AuditAction.CreateUser)}`);
    expect(logs[0]).toMatchObject({
      statusCode: 403,
      userEmail: administratorEmail,
      details: { organizationId: String(otherMerchant.organizationId) },
    });
  });

  it('records failed logins with the email that was tried', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: administratorEmail, password: 'no-es-la-clave' })
      .expect(401);
    const logs = await findLogs(superadminToken, `?action=${encodeURIComponent(AuditAction.Login)}`);
    expect(logs[0]).toMatchObject({
      statusCode: 401,
      userEmail: null,
      details: { email: administratorEmail },
    });
  });

  it('shows a merchant administrator only the actions of their organization', async () => {
    const logs = await findLogs(administratorToken);
    expect(logs.length).toBeGreaterThan(0);
    for (const log of logs) {
      expect(log.organizationName).toBe('Baleadas Doña Tere');
    }
  });

  it('keeps agents out of the audit log', async () => {
    const agentEmail = `agent-${ownMerchant.organizationId}@vola.test`;
    await sendAs(app, administratorToken)
      .post(`/organizations/${ownMerchant.organizationId}/users`)
      .send({
        name: 'Cindy Flores',
        email: agentEmail,
        phoneNumber: '+50433087719',
        password: TEST_PASSWORD,
        role: RoleName.Agent,
      })
      .expect(201);
    const agentToken = await logIn(app, agentEmail);
    await sendAs(app, agentToken).get('/audit-logs').expect(403);
  });

  it('shows an order before and after it was cancelled, with names instead of ids', async () => {
    const orderId = await createOrder(app, administratorToken, {
      branchId: ownMerchant.branchId,
      paymentMethod: PaymentMethod.Card,
    });
    await sendAs(app, superadminToken)
      .put(`/orders/${orderId}/cancel`)
      .send({ cancellationReason: 'El cliente ya no lo quiere' })
      .expect(200);
    const [log] = await findLogs(superadminToken, `?action=${encodeURIComponent(AuditAction.CancelOrder)}`);
    const response = await sendAs(app, superadminToken).get(`/audit-logs/${log.id}`).expect(200);
    const detail = response.body as AuditLogDetail;
    expect(detail.namedDetails.orderId).toContain(`Orden #${orderId}`);
    expect(detail.before).toMatchObject({ merchant: 'Baleadas Doña Tere', status: 'Nueva' });
    expect(detail.after).toMatchObject({
      status: 'Cancelada',
      cancellationReason: 'El cliente ya no lo quiere',
    });
  });

  it('keeps the detail of another organization out of reach', async () => {
    const [log] = await findLogs(superadminToken, `?action=${encodeURIComponent(AuditAction.CancelOrder)}`);
    await sendAs(app, administratorToken).get(`/audit-logs/${log.id}`).expect(404);
  });

  it('keeps no before and after for a login', async () => {
    const [log] = await findLogs(superadminToken, `?action=${encodeURIComponent(AuditAction.Login)}`);
    const response = await sendAs(app, superadminToken).get(`/audit-logs/${log.id}`).expect(200);
    expect(response.body).toMatchObject({ before: null, after: null });
  });
});
