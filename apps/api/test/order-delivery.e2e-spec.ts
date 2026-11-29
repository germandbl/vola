import { INestApplication } from '@nestjs/common';
import { OrderStatus, PaymentMethod } from '@vola/shared';
import request from 'supertest';
import { App } from 'supertest/types.js';
import {
  DRIVER_ROUTE,
  ORDER_TOTAL,
  VOLA_DELIVERY_FEE,
  createAvailableDriver,
  createMerchantWithBranch,
  createOrder,
  sendAs,
  type DriverSetup,
  type MerchantSetup,
} from './support/delivery-setup.js';
import {
  SUPERADMIN_EMAIL,
  createSuperadmin,
  createTestApp,
  logIn,
  resetDatabase,
} from './support/test-app.js';

describe('Order delivery (e2e): from creating the order to settling the cash', () => {
  let app: INestApplication<App>;
  let superadminToken: string;
  let merchant: MerchantSetup;
  let driver: DriverSetup;

  beforeAll(async () => {
    app = await createTestApp();
    await resetDatabase(app);
    const { platformOrganizationId } = await createSuperadmin(app);
    superadminToken = await logIn(app, SUPERADMIN_EMAIL);
    merchant = await createMerchantWithBranch(app, superadminToken, 'Baleadas Doña Tere');
    driver = await createAvailableDriver(app, superadminToken, {
      organizationId: platformOrganizationId,
      merchantIds: [merchant.merchantId],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates, assigns, delivers, tracks and settles a cash order', async () => {
    const superadmin = sendAs(app, superadminToken);
    const orderId = await createOrder(app, superadminToken, {
      branchId: merchant.branchId,
      paymentMethod: PaymentMethod.Cash,
    });

    await superadmin
      .put(`/orders/${orderId}/driver`)
      .send({ driverId: driver.driverId })
      .expect(200);
    const assigned = await sendAs(app, driver.driverToken)
      .get('/orders/assigned-to-me')
      .expect(200);
    expect(assigned.body).toEqual([expect.objectContaining({ id: orderId })]);

    for (const status of DRIVER_ROUTE) {
      await sendAs(app, driver.driverToken)
        .put(`/orders/${orderId}/status`)
        .send({ status })
        .expect(200);
    }

    const detail = await superadmin.get(`/orders/${orderId}`).expect(200);
    expect(detail.body).toMatchObject({
      status: OrderStatus.Delivered,
      total: ORDER_TOTAL,
      volaDeliveryFee: VOLA_DELIVERY_FEE,
    });

    const tracking = await request(app.getHttpServer())
      .get(`/tracking/${detail.body.trackingCode}`)
      .expect(200);
    expect(tracking.body.status).toBe(OrderStatus.Delivered);

    const pendingCash = await superadmin.get('/settlements/drivers').expect(200);
    expect(pendingCash.body.items).toEqual([
      expect.objectContaining({ driverId: driver.driverId, orderCount: 1, amount: ORDER_TOTAL }),
    ]);

    await superadmin.post(`/settlements/drivers/${driver.driverId}`).expect(204);
    await superadmin.post(`/settlements/drivers/${driver.driverId}`).expect(409);
    const afterSettlement = await superadmin.get('/settlements/drivers').expect(200);
    expect(afterSettlement.body.items).toEqual([]);
  });

  it('does not let the driver skip a step of the route', async () => {
    const orderId = await createOrder(app, superadminToken, {
      branchId: merchant.branchId,
      paymentMethod: PaymentMethod.Card,
    });
    await sendAs(app, superadminToken)
      .put(`/orders/${orderId}/driver`)
      .send({ driverId: driver.driverId })
      .expect(200);

    await sendAs(app, driver.driverToken)
      .put(`/orders/${orderId}/status`)
      .send({ status: OrderStatus.Delivered })
      .expect(409);
  });
});
