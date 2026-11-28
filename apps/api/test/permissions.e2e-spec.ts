import { INestApplication } from '@nestjs/common';
import { PaymentMethod, RoleName } from '@vola/shared';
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

describe('Permissions (integration): each organization only sees its own data', () => {
  let app: INestApplication<App>;
  let superadminToken: string;
  let ownMerchant: MerchantSetup;
  let otherMerchant: MerchantSetup;
  let otherOrderId: number;
  let administratorToken: string;
  let agentToken: string;

  async function createUser(organizationId: number, role: RoleName): Promise<string> {
    const email = `${role}-${organizationId}@vola.test`;
    await sendAs(app, superadminToken)
      .post(`/organizations/${organizationId}/users`)
      .send({ name: `Usuario ${role}`, email, phoneNumber: '+50466665555', password: TEST_PASSWORD, role })
      .expect(201);
    return logIn(app, email);
  }

  beforeAll(async () => {
    app = await createTestApp();
    await resetDatabase(app);
    await createSuperadmin(app);
    superadminToken = await logIn(app, SUPERADMIN_EMAIL);
    ownMerchant = await createMerchantWithBranch(app, superadminToken, 'Baleadas Doña Tere');
    otherMerchant = await createMerchantWithBranch(app, superadminToken, 'Pupusería La Ceiba');
    otherOrderId = await createOrder(app, superadminToken, {
      branchId: otherMerchant.branchId,
      paymentMethod: PaymentMethod.Cash,
    });
    administratorToken = await createUser(ownMerchant.organizationId, RoleName.Administrator);
    agentToken = await createUser(ownMerchant.organizationId, RoleName.Agent);
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects requests without a session', async () => {
    await sendAs(app, 'token-inventado').get('/orders').expect(401);
  });

  it('lets an administrator see their organization but not another one', async () => {
    const administrator = sendAs(app, administratorToken);
    await administrator.get(`/organizations/${ownMerchant.organizationId}`).expect(200);
    await administrator.get(`/organizations/${otherMerchant.organizationId}`).expect(403);
    await administrator.get('/organizations').expect(403);
  });

  it('hides orders of another organization as if they did not exist', async () => {
    await sendAs(app, administratorToken).get(`/orders/${otherOrderId}`).expect(404);
    const orders = await sendAs(app, administratorToken).get('/orders').expect(200);
    expect(orders.body.items).toEqual([]);
  });

  it('does not let an administrator create orders for another organization', async () => {
    await sendAs(app, administratorToken)
      .post('/orders')
      .send({
        branchId: otherMerchant.branchId,
        customerName: 'Karla Mejía',
        customerPhone: '+50499998888',
        deliveryAddress: 'Col. Palmira, casa 12',
        deliveryLatitude: 14.0989,
        deliveryLongitude: -87.1907,
        items: [{ name: 'Pupusa', quantity: 1, unitPrice: 20 }],
        customerDeliveryFee: 40,
        paymentMethod: PaymentMethod.Cash,
      })
      .expect(403);
  });

  it('does not let an agent without permissions create orders', async () => {
    await sendAs(app, agentToken)
      .post('/orders')
      .send({
        branchId: ownMerchant.branchId,
        customerName: 'Karla Mejía',
        customerPhone: '+50499998888',
        deliveryAddress: 'Col. Palmira, casa 12',
        deliveryLatitude: 14.0989,
        deliveryLongitude: -87.1907,
        items: [{ name: 'Baleada', quantity: 1, unitPrice: 25 }],
        customerDeliveryFee: 40,
        paymentMethod: PaymentMethod.Cash,
      })
      .expect(403);
  });

  it('keeps invoicing merchants for Volá! only', async () => {
    const administrator = sendAs(app, administratorToken);
    await administrator.get('/invoices/pending').expect(403);
    await administrator
      .post(`/invoices/pending/${ownMerchant.organizationId}`)
      .send({ from: '2026-01-01', to: '2026-01-31' })
      .expect(403);
  });

  it('does not let an agent without permissions settle cash', async () => {
    await sendAs(app, agentToken).get('/settlements/drivers').expect(403);
  });
});
