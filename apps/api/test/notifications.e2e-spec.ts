import { INestApplication } from '@nestjs/common';
import { NotificationKind, PaymentMethod, type Notification } from '@vola/shared';
import request from 'supertest';
import { App } from 'supertest/types.js';
import {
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

describe('Notifications (integration): drivers hear about the orders they get or lose', () => {
  let app: INestApplication<App>;
  let superadminToken: string;
  let merchantSetup: MerchantSetup;
  let merchantDriver: DriverSetup;
  let volaDriver: DriverSetup;

  async function findUnread(driver: DriverSetup): Promise<Notification[]> {
    const response = await sendAs(app, driver.driverToken)
      .get('/notifications/unread')
      .expect(200);
    return response.body as Notification[];
  }

  async function markAllAsRead(driver: DriverSetup): Promise<void> {
    for (const notification of await findUnread(driver)) {
      await sendAs(app, driver.driverToken)
        .put(`/notifications/${notification.id}/read`)
        .expect(204);
    }
  }

  beforeAll(async () => {
    app = await createTestApp();
    await resetDatabase(app);
    const { platformOrganizationId } = await createSuperadmin(app);
    superadminToken = await logIn(app, SUPERADMIN_EMAIL);
    merchantSetup = await createMerchantWithBranch(app, superadminToken, 'Baleadas Doña Mary');
    const merchantIds = [merchantSetup.merchantId];
    merchantDriver = await createAvailableDriver(app, superadminToken, {
      organizationId: merchantSetup.organizationId,
      merchantIds,
    });
    volaDriver = await createAvailableDriver(app, superadminToken, {
      organizationId: platformOrganizationId,
      merchantIds,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await markAllAsRead(merchantDriver);
    await markAllAsRead(volaDriver);
  });

  it('tells the driver when an order is assigned to them', async () => {
    const orderId = await createOrder(app, superadminToken, {
      branchId: merchantSetup.branchId,
      paymentMethod: PaymentMethod.Cash,
    });

    await sendAs(app, superadminToken)
      .put(`/orders/${orderId}/driver`)
      .send({ driverId: merchantDriver.driverId })
      .expect(200);

    expect(await findUnread(merchantDriver)).toMatchObject([
      { kind: NotificationKind.OrderAssigned, orderId },
    ]);
    expect(await findUnread(volaDriver)).toEqual([]);
  });

  it('tells both drivers when an order is reassigned', async () => {
    const orderId = await createOrder(app, superadminToken, {
      branchId: merchantSetup.branchId,
      paymentMethod: PaymentMethod.Cash,
    });
    await sendAs(app, superadminToken)
      .put(`/orders/${orderId}/driver`)
      .send({ driverId: merchantDriver.driverId })
      .expect(200);
    await markAllAsRead(merchantDriver);

    await sendAs(app, superadminToken)
      .put(`/orders/${orderId}/reassign`)
      .send({ driverId: volaDriver.driverId })
      .expect(200);

    expect(await findUnread(merchantDriver)).toMatchObject([
      { kind: NotificationKind.OrderUnassigned, orderId },
    ]);
    expect(await findUnread(volaDriver)).toMatchObject([
      { kind: NotificationKind.OrderAssigned, orderId },
    ]);
  });

  it('tells the driver when the order is released', async () => {
    const orderId = await createOrder(app, superadminToken, {
      branchId: merchantSetup.branchId,
      paymentMethod: PaymentMethod.Cash,
    });
    await sendAs(app, superadminToken)
      .put(`/orders/${orderId}/driver`)
      .send({ driverId: volaDriver.driverId })
      .expect(200);
    await markAllAsRead(volaDriver);

    await request(app.getHttpServer())
      .delete(`/orders/${orderId}/driver`)
      .set('Authorization', `Bearer ${superadminToken}`)
      .expect(200);

    expect(await findUnread(volaDriver)).toMatchObject([
      { kind: NotificationKind.OrderUnassigned, orderId },
    ]);
  });

  it('does not let a driver mark the notification of another driver as read', async () => {
    const orderId = await createOrder(app, superadminToken, {
      branchId: merchantSetup.branchId,
      paymentMethod: PaymentMethod.Cash,
    });
    await sendAs(app, superadminToken)
      .put(`/orders/${orderId}/driver`)
      .send({ driverId: merchantDriver.driverId })
      .expect(200);
    const [notification] = await findUnread(merchantDriver);

    await sendAs(app, volaDriver.driverToken)
      .put(`/notifications/${notification.id}/read`)
      .expect(404);

    expect(await findUnread(merchantDriver)).toHaveLength(1);
  });
});
