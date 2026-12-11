import { INestApplication } from '@nestjs/common';
import { OrderStatus, PaymentMethod, PreparationStatus } from '@vola/shared';
import { App } from 'supertest/types.js';
import {
  createMerchantWithBranch,
  createOrder,
  sendAs,
  type MerchantSetup,
} from './support/delivery-setup.js';
import {
  SUPERADMIN_EMAIL,
  createSuperadmin,
  createTestApp,
  logIn,
  resetDatabase,
} from './support/test-app.js';

const CANCELLATION_REASON = 'El cliente ya no lo quiere.';

describe('Order management (integration): Volá! prepares, completes and cancels orders', () => {
  let app: INestApplication<App>;
  let superadminToken: string;
  let merchantSetup: MerchantSetup;

  function createCashOrder(): Promise<number> {
    return createOrder(app, superadminToken, {
      branchId: merchantSetup.branchId,
      paymentMethod: PaymentMethod.Cash,
    });
  }

  function changePreparation(orderId: number, preparationStatus: PreparationStatus) {
    return sendAs(app, superadminToken)
      .put(`/orders/${orderId}/preparation`)
      .send({ preparationStatus });
  }

  function cancelOrder(orderId: number, cancellationReason = CANCELLATION_REASON) {
    return sendAs(app, superadminToken)
      .put(`/orders/${orderId}/cancel`)
      .send({ cancellationReason });
  }

  beforeAll(async () => {
    app = await createTestApp();
    await resetDatabase(app);
    await createSuperadmin(app);
    superadminToken = await logIn(app, SUPERADMIN_EMAIL);
    merchantSetup = await createMerchantWithBranch(app, superadminToken, 'Baleadas Doña Mary');
  });

  afterAll(async () => {
    await app.close();
  });

  it('marks the preparation one step at a time', async () => {
    const orderId = await createCashOrder();

    await changePreparation(orderId, PreparationStatus.Ready).expect(409);
    await changePreparation(orderId, PreparationStatus.Preparing).expect(200);
    const ready = await changePreparation(orderId, PreparationStatus.Ready).expect(200);

    expect(ready.body.preparationStatus).toBe(PreparationStatus.Ready);
  });

  it('completes an order and keeps it from being cancelled afterwards', async () => {
    const orderId = await createCashOrder();

    const completed = await sendAs(app, superadminToken)
      .put(`/orders/${orderId}/complete`)
      .expect(200);

    expect(completed.body.status).toBe(OrderStatus.Delivered);
    expect(completed.body.statusHistory).toMatchObject([{ status: OrderStatus.Delivered }]);
    await cancelOrder(orderId).expect(409);
  });

  it('cancels an order with the reason and records it in the history', async () => {
    const orderId = await createCashOrder();

    const cancelled = await cancelOrder(orderId).expect(200);

    expect(cancelled.body).toMatchObject({
      status: OrderStatus.Cancelled,
      cancellationReason: CANCELLATION_REASON,
      statusHistory: [{ status: OrderStatus.Cancelled, cancellationReason: CANCELLATION_REASON }],
    });
    await cancelOrder(orderId).expect(409);
  });

  it('asks for a reason to cancel', async () => {
    const orderId = await createCashOrder();

    await cancelOrder(orderId, '   ').expect(400);

    const order = await sendAs(app, superadminToken).get(`/orders/${orderId}`).expect(200);
    expect(order.body.status).toBe(OrderStatus.New);
  });
});
