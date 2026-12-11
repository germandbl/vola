import { INestApplication } from '@nestjs/common';
import { DASHBOARD_DAYS, OrderStatus, PaymentMethod, RoleName } from '@vola/shared';
import { App } from 'supertest/types.js';
import {
  CUSTOMER_DELIVERY_FEE,
  ORDER_TOTAL,
  VOLA_DELIVERY_FEE,
  createAvailableDriver,
  createMerchantWithBranch,
  createOrder,
  deliverOrder,
  sendAs,
  type DriverSetup,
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

describe('Reports (integration): the dashboard and the reports count only what each user can see', () => {
  let app: INestApplication<App>;
  let superadminToken: string;
  let administratorToken: string;
  let ownMerchant: MerchantSetup;
  let otherMerchant: MerchantSetup;
  let driver: DriverSetup;

  beforeAll(async () => {
    app = await createTestApp();
    await resetDatabase(app);
    const { platformOrganizationId } = await createSuperadmin(app);
    superadminToken = await logIn(app, SUPERADMIN_EMAIL);
    ownMerchant = await createMerchantWithBranch(app, superadminToken, 'Baleadas Doña Tere');
    otherMerchant = await createMerchantWithBranch(app, superadminToken, 'Pupusería La Ceiba');
    driver = await createAvailableDriver(app, superadminToken, {
      organizationId: platformOrganizationId,
      merchantIds: [ownMerchant.merchantId],
    });

    const deliveredOrderId = await createOrder(app, superadminToken, {
      branchId: ownMerchant.branchId,
      paymentMethod: PaymentMethod.Cash,
    });
    await deliverOrder(app, { superadminToken, driver, orderId: deliveredOrderId });
    const cancelledOrderId = await createOrder(app, superadminToken, {
      branchId: ownMerchant.branchId,
      paymentMethod: PaymentMethod.Card,
    });
    await sendAs(app, superadminToken)
      .put(`/orders/${cancelledOrderId}/cancel`)
      .send({ cancellationReason: 'El cliente ya no lo quiere.' })
      .expect(200);
    await createOrder(app, superadminToken, {
      branchId: otherMerchant.branchId,
      paymentMethod: PaymentMethod.Card,
    });

    const administratorEmail = 'admin@baleadas.test';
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

  it('shows a merchant only the numbers of their own orders today', async () => {
    const dashboard = await sendAs(app, administratorToken).get('/reports/dashboard').expect(200);
    expect(dashboard.body).toMatchObject({
      today: {
        orderCount: 2,
        deliveredCount: 1,
        cancelledCount: 1,
        sales: [{ currency: 'HNL', amount: ORDER_TOTAL }],
      },
      activeCount: 0,
      withoutDriverCount: 0,
      driversOnRouteCount: 0,
      pendingAccountRequestCount: null,
      topBranchesThisMonth: [
        { branchId: ownMerchant.branchId, deliveredCount: 1 },
      ],
      funnelThisMonth: {
        createdCount: 2,
        assignedCount: 1,
        pickedUpCount: 1,
        deliveredCount: 1,
      },
    });
    expect(dashboard.body.dailyDeliveries).toHaveLength(DASHBOARD_DAYS);
    expect(dashboard.body.dailyDeliveries.at(-1).deliveredCount).toBe(1);
  });

  it('shows Volá! every organization and the pending account requests', async () => {
    const dashboard = await sendAs(app, superadminToken).get('/reports/dashboard').expect(200);
    expect(dashboard.body).toMatchObject({
      today: { orderCount: 3 },
      activeCount: 1,
      withoutDriverCount: 1,
      pendingAccountRequestCount: 0,
      funnelThisMonth: {
        createdCount: 3,
        assignedCount: 1,
        pickedUpCount: 1,
        deliveredCount: 1,
      },
    });
  });

  it('adds up sales by branch counting only delivered orders', async () => {
    const report = await sendAs(app, administratorToken).get('/reports/branches').expect(200);
    expect(report.body.rows).toEqual([
      expect.objectContaining({
        branchId: ownMerchant.branchId,
        orderCount: 2,
        deliveredCount: 1,
        cancelledCount: 1,
        sales: ORDER_TOTAL,
        cashSales: ORDER_TOTAL,
        cardSales: 0,
        customerDeliveryFees: CUSTOMER_DELIVERY_FEE,
        volaDeliveryFees: VOLA_DELIVERY_FEE,
      }),
    ]);
  });

  it('lists the deliveries of each driver and every order in the period', async () => {
    const drivers = await sendAs(app, superadminToken).get('/reports/drivers').expect(200);
    expect(drivers.body.rows).toEqual([
      expect.objectContaining({
        driverId: driver.driverId,
        deliveredCount: 1,
        cashCollected: ORDER_TOTAL,
      }),
    ]);

    const orders = await sendAs(app, administratorToken).get('/reports/orders').expect(200);
    expect(orders.body.rows.map((row: { status: string }) => row.status)).toEqual([
      OrderStatus.Delivered,
      OrderStatus.Cancelled,
    ]);
  });

  it('rejects a period that ends before it starts', async () => {
    const response = await sendAs(app, superadminToken)
      .get('/reports/orders?from=2026-12-10&to=2026-12-01')
      .expect(400);
    expect(response.body.issues[0].path).toEqual(['from']);
  });
});
