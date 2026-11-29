import { INestApplication } from '@nestjs/common';
import {
  DayOfWeek,
  DeliveryFeeBasis,
  OrderStatus,
  PaymentMethod,
} from '@vola/shared';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { TEST_PASSWORD, findCountryId, logIn } from './test-app.js';

export const VOLA_DELIVERY_FEE = 30;
export const ITEM_PRICE = 25;
export const ITEM_QUANTITY = 3;
export const CUSTOMER_DELIVERY_FEE = 40;
export const ORDER_TOTAL = ITEM_PRICE * ITEM_QUANTITY + CUSTOMER_DELIVERY_FEE;

export const DRIVER_ROUTE = [
  OrderStatus.HeadingToBranch,
  OrderStatus.AtBranch,
  OrderStatus.OnTheWay,
  OrderStatus.Delivered,
];

export interface MerchantSetup {
  organizationId: number;
  merchantId: number;
  branchId: number;
}

export interface DriverSetup {
  driverId: number;
  driverToken: string;
}

function createAlwaysOpenHours() {
  return Object.values(DayOfWeek).map((day) => ({
    day,
    isOpen: true,
    opensAt: '00:00',
    closesAt: '23:59',
  }));
}

export function sendAs(app: INestApplication<App>, token: string) {
  const server = app.getHttpServer();
  const withToken = (test: request.Test) =>
    test.set('Authorization', `Bearer ${token}`);
  return {
    get: (path: string) => withToken(request(server).get(path)),
    post: (path: string) => withToken(request(server).post(path)),
    put: (path: string) => withToken(request(server).put(path)),
    patch: (path: string) => withToken(request(server).patch(path)),
  };
}

export async function createMerchantWithBranch(
  app: INestApplication<App>,
  superadminToken: string,
  name: string,
  countryCode = 'HN',
): Promise<MerchantSetup> {
  const superadmin = sendAs(app, superadminToken);
  const organization = await superadmin
    .post('/organizations')
    .send({ name, countryId: await findCountryId(app, countryCode) })
    .expect(201);
  const organizationId = organization.body.id as number;
  const merchant = await superadmin
    .post(`/organizations/${organizationId}/merchants`)
    .send({
      name,
      contactName: 'Teresa Flores',
      contactEmail: 'tere@baleadas.test',
      contactPhone: '+50488887777',
    })
    .expect(201);
  const merchantId = merchant.body.id as number;
  await superadmin
    .put(`/merchants/${merchantId}/order-count-fee-rate`)
    .send({ ranges: [{ upToOrderCount: null, fee: VOLA_DELIVERY_FEE }] })
    .expect(200);
  await superadmin
    .put(`/merchants/${merchantId}/delivery-fee-basis`)
    .send({ basis: DeliveryFeeBasis.CompletedOrders })
    .expect(200);
  const branch = await superadmin
    .post(`/merchants/${merchantId}/branches`)
    .send({
      name: 'Centro',
      address: 'Barrio El Centro, Tegucigalpa',
      latitude: 14.1058,
      longitude: -87.2047,
      openingHours: createAlwaysOpenHours(),
    })
    .expect(201);
  return { organizationId, merchantId, branchId: branch.body.id as number };
}

export async function createAvailableDriver(
  app: INestApplication<App>,
  superadminToken: string,
  { organizationId, merchantIds }: { organizationId: number; merchantIds: number[] },
): Promise<DriverSetup> {
  const email = `motorista-${organizationId}@vola.test`;
  const driver = await sendAs(app, superadminToken)
    .post('/drivers')
    .send({
      name: 'Luis Motorista',
      email,
      phoneNumber: '+50477776666',
      password: TEST_PASSWORD,
      organizationId,
      // Lo usa solo un motorista de Volá!; uno de cliente trabaja en el país del cliente.
      countryId: await findCountryId(app, 'HN'),
      merchantIds,
    })
    .expect(201);
  const driverToken = await logIn(app, email);
  await sendAs(app, driverToken)
    .put('/drivers/me/availability')
    .send({ isAvailable: true })
    .expect(200);
  return { driverId: driver.body.id as number, driverToken };
}

export async function createOrder(
  app: INestApplication<App>,
  token: string,
  {
    branchId,
    paymentMethod,
    customer = { name: 'Karla Mejía', phone: '+50499998888' },
  }: {
    branchId: number;
    paymentMethod: PaymentMethod;
    customer?: { name: string; phone: string };
  },
): Promise<number> {
  const created = await sendAs(app, token)
    .post('/orders')
    .send({
      branchId,
      customerName: customer.name,
      customerPhone: customer.phone,
      deliveryAddress: 'Col. Palmira, casa 12',
      deliveryLatitude: 14.0989,
      deliveryLongitude: -87.1907,
      items: [{ name: 'Baleada sencilla', quantity: ITEM_QUANTITY, unitPrice: ITEM_PRICE }],
      customerDeliveryFee: CUSTOMER_DELIVERY_FEE,
      paymentMethod,
    })
    .expect(201);
  return created.body.id as number;
}

export async function deliverOrder(
  app: INestApplication<App>,
  { superadminToken, driver, orderId }: { superadminToken: string; driver: DriverSetup; orderId: number },
): Promise<void> {
  await sendAs(app, superadminToken)
    .put(`/orders/${orderId}/driver`)
    .send({ driverId: driver.driverId })
    .expect(200);
  for (const status of DRIVER_ROUTE) {
    await sendAs(app, driver.driverToken)
      .put(`/orders/${orderId}/status`)
      .send({ status })
      .expect(200);
  }
}
