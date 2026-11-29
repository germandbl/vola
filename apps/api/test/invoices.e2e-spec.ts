import { INestApplication } from '@nestjs/common';
import { PaymentMethod } from '@vola/shared';
import { inArray } from 'drizzle-orm';
import { App } from 'supertest/types.js';
import { orders } from '../src/orders/orders.schema.js';
import {
  VOLA_DELIVERY_FEE,
  createAvailableDriver,
  createMerchantWithBranch,
  createOrder,
  deliverOrder,
  sendAs,
  type MerchantSetup,
} from './support/delivery-setup.js';
import {
  SUPERADMIN_EMAIL,
  createSuperadmin,
  createTestApp,
  getDatabase,
  logIn,
  resetDatabase,
} from './support/test-app.js';

// Solo se factura hasta ayer, así que las entregas se mueven a un día que ya terminó.
const BILLED_DAY = '2026-11-02';
const DELIVERED_AT = new Date(`${BILLED_DAY}T18:00:00Z`);
const DELIVERED_ORDER_COUNT = 2;

describe('Delivery invoices (integration): Volá! bills each delivery once', () => {
  let app: INestApplication<App>;
  let superadminToken: string;
  let merchant: MerchantSetup;

  beforeAll(async () => {
    app = await createTestApp();
    await resetDatabase(app);
    const { platformOrganizationId } = await createSuperadmin(app);
    superadminToken = await logIn(app, SUPERADMIN_EMAIL);
    merchant = await createMerchantWithBranch(app, superadminToken, 'Baleadas Doña Tere');
    const driver = await createAvailableDriver(app, superadminToken, {
      organizationId: platformOrganizationId,
      merchantIds: [merchant.merchantId],
    });

    const orderIds: number[] = [];
    for (let index = 0; index < DELIVERED_ORDER_COUNT; index++) {
      const orderId = await createOrder(app, superadminToken, {
        branchId: merchant.branchId,
        paymentMethod: PaymentMethod.Card,
      });
      await deliverOrder(app, { superadminToken, driver, orderId });
      orderIds.push(orderId);
    }
    await getDatabase(app)
      .update(orders)
      .set({ statusChangedAt: DELIVERED_AT })
      .where(inArray(orders.id, orderIds));
  });

  afterAll(async () => {
    await app.close();
  });

  it('invoices the Volá! fee of the delivered orders and records the payment once', async () => {
    const superadmin = sendAs(app, superadminToken);
    const expectedAmount = VOLA_DELIVERY_FEE * DELIVERED_ORDER_COUNT;

    const pending = await superadmin.get('/invoices/pending').expect(200);
    expect(pending.body.items).toEqual([
      expect.objectContaining({
        organizationId: merchant.organizationId,
        orderCount: DELIVERED_ORDER_COUNT,
        amount: expectedAmount,
      }),
    ]);

    const range = { from: BILLED_DAY, to: BILLED_DAY };
    await superadmin.post(`/invoices/pending/${merchant.organizationId}`).send(range).expect(204);
    const afterInvoice = await superadmin.get('/invoices/pending').expect(200);
    expect(afterInvoice.body.items).toEqual([]);

    const invoices = await superadmin.get('/invoices').expect(200);
    expect(invoices.body.items).toEqual([
      expect.objectContaining({ amount: expectedAmount, orderCount: DELIVERED_ORDER_COUNT, paidAt: null }),
    ]);
    const invoiceId = invoices.body.items[0].id as number;
    const invoiceOrders = await superadmin.get(`/invoices/${invoiceId}/orders`).expect(200);
    expect(invoiceOrders.body.totalItems).toBe(DELIVERED_ORDER_COUNT);

    await superadmin.post(`/invoices/${invoiceId}/payment`).expect(204);
    await superadmin.post(`/invoices/${invoiceId}/payment`).expect(409);
  });

  it('does not invoice the same days twice', async () => {
    await sendAs(app, superadminToken)
      .post(`/invoices/pending/${merchant.organizationId}`)
      .send({ from: BILLED_DAY, to: BILLED_DAY })
      .expect(400);
  });

  it('does not invoice a day that has not ended', async () => {
    const today = new Date().toISOString().slice(0, 10);
    await sendAs(app, superadminToken)
      .post(`/invoices/pending/${merchant.organizationId}`)
      .send({ from: today, to: today })
      .expect(400);
  });
});
