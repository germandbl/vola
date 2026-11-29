import { INestApplication } from '@nestjs/common';
import {
  DriverAvailability,
  InvoicePaymentStatus,
  OrderGroup,
  PAGE_SIZE,
  PaymentMethod,
  SettlementType,
  formatRequestCode,
} from '@vola/shared';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { addDays, findRegionDate } from '../src/common/region-calendar.js';
import { invoices } from '../src/invoices/invoices.schema.js';
import { users } from '../src/users/users.schema.js';
import {
  createAvailableDriver,
  createMerchantWithBranch,
  createOrder,
  deliverOrder,
  sendAs,
  type MerchantSetup,
} from './support/delivery-setup.js';
import {
  SUPERADMIN_EMAIL,
  TEST_PASSWORD,
  createSuperadmin,
  createTestApp,
  findCountryId,
  getDatabase,
  logIn,
  resetDatabase,
} from './support/test-app.js';

const KARLA_ORDER_COUNT = PAGE_SIZE + 2;
const MARIO = { name: 'Mario Pérez', phone: '+502 5555-4444' };

interface PageBody {
  items: { id: number }[];
  totalItems: number;
  totalPages: number;
}

describe('List filters (integration): filtered on the server and paginated', () => {
  let app: INestApplication<App>;
  let superadminToken: string;
  let platformOrganizationId: number;
  let baleadas: MerchantSetup;
  let cafe: MerchantSetup;
  let marioOrderId: number;

  async function findPage(path: string): Promise<PageBody> {
    const response = await sendAs(app, superadminToken).get(path).expect(200);
    return response.body as PageBody;
  }

  beforeAll(async () => {
    app = await createTestApp();
    await resetDatabase(app);
    ({ platformOrganizationId } = await createSuperadmin(app));
    superadminToken = await logIn(app, SUPERADMIN_EMAIL);
    baleadas = await createMerchantWithBranch(app, superadminToken, 'Baleadas Doña Mary');
    cafe = await createMerchantWithBranch(app, superadminToken, 'Café Las Lomas', 'GT');

    for (let index = 0; index < KARLA_ORDER_COUNT; index++) {
      await createOrder(app, superadminToken, {
        branchId: baleadas.branchId,
        paymentMethod: PaymentMethod.Card,
      });
    }
    marioOrderId = await createOrder(app, superadminToken, {
      branchId: cafe.branchId,
      paymentMethod: PaymentMethod.Card,
      customer: MARIO,
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('searches orders by customer and keeps the pagination of the filtered list', async () => {
    const firstPage = await findPage('/orders?search=karla');
    expect(firstPage.totalItems).toBe(KARLA_ORDER_COUNT);
    expect(firstPage.totalPages).toBe(2);
    const secondPage = await findPage('/orders?search=karla&page=2');
    expect(secondPage.items).toHaveLength(KARLA_ORDER_COUNT - PAGE_SIZE);
  });

  it('finds an order by its number, the phone digits or the merchant', async () => {
    for (const search of [`#${marioOrderId}`, '5555 4444', 'lomas']) {
      const page = await findPage(`/orders?search=${encodeURIComponent(search)}`);
      expect(page.items.map((order) => order.id)).toEqual([marioOrderId]);
    }
    const noMatch = await findPage('/orders?search=100%25');
    expect(noMatch.totalItems).toBe(0);
  });

  it('filters orders by the day they were created, in the region time', async () => {
    const today = findRegionDate(new Date());
    const createdToday = await findPage(`/orders?from=${today}&to=${today}`);
    expect(createdToday.totalItems).toBe(KARLA_ORDER_COUNT + 1);
    const tomorrow = await findPage(`/orders?from=${addDays(today, 1)}`);
    expect(tomorrow.totalItems).toBe(0);
    const cancelled = await findPage(`/orders?group=${OrderGroup.Cancelled}&search=karla`);
    expect(cancelled.totalItems).toBe(0);
  });

  it('ignores an invalid filter instead of failing', async () => {
    const page = await findPage('/orders?from=ayer&page=abc');
    expect(page.totalItems).toBe(KARLA_ORDER_COUNT + 1);
  });

  it('filters organizations by name and country', async () => {
    const byName = await findPage('/organizations?search=LOMAS');
    expect(byName.items.map((organization) => organization.id)).toEqual([cafe.organizationId]);
    const byCountry = await findPage(`/organizations?countryId=${await findCountryId(app, 'HN')}`);
    expect(byCountry.items.map((organization) => organization.id)).toEqual([baleadas.organizationId]);
  });

  it('filters invoices by payment status and client', async () => {
    const [superadmin] = await getDatabase(app)
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, SUPERADMIN_EMAIL));
    const period = { periodStart: '2026-11-01', periodEnd: '2026-11-07', amount: 30 };
    await getDatabase(app)
      .insert(invoices)
      .values([
        { ...period, organizationId: baleadas.organizationId, createdByUserId: superadmin.id },
        {
          ...period,
          organizationId: cafe.organizationId,
          createdByUserId: superadmin.id,
          paidAt: new Date(),
          paidByUserId: superadmin.id,
        },
      ]);

    const unpaid = await findPage(`/invoices?paymentStatus=${InvoicePaymentStatus.Unpaid}`);
    expect(unpaid.totalItems).toBe(1);
    const paidOfBaleadas = await findPage(
      `/invoices?paymentStatus=${InvoicePaymentStatus.Paid}&search=baleadas`,
    );
    expect(paidOfBaleadas.totalItems).toBe(0);
  });

  it('filters the settlement history by type and by driver name', async () => {
    const driver = await createAvailableDriver(app, superadminToken, {
      organizationId: platformOrganizationId,
      merchantIds: [baleadas.merchantId],
    });
    const orderId = await createOrder(app, superadminToken, {
      branchId: baleadas.branchId,
      paymentMethod: PaymentMethod.Cash,
    });
    await deliverOrder(app, { superadminToken, driver, orderId });
    await sendAs(app, superadminToken).post(`/settlements/drivers/${driver.driverId}`).expect(204);

    const toPlatform = await findPage(
      `/settlements/history?type=${SettlementType.DriverToPlatform}&search=luis`,
    );
    expect(toPlatform.totalItems).toBe(1);
    const toMerchant = await findPage(`/settlements/history?type=${SettlementType.DriverToMerchant}`);
    expect(toMerchant.totalItems).toBe(0);
  });

  it('filters drivers by search, owner and availability', async () => {
    const drivers = sendAs(app, superadminToken);
    const available = await drivers
      .get(`/drivers?availability=${DriverAvailability.Available}&ownerId=${platformOrganizationId}`)
      .expect(200);
    expect(available.body.items).toHaveLength(1);
    const unavailable = await drivers
      .get(`/drivers?availability=${DriverAvailability.Unavailable}`)
      .expect(200);
    expect(unavailable.body.items).toHaveLength(0);
    const byEmail = await drivers.get('/drivers?search=nadie@vola.test').expect(200);
    expect(byEmail.body.items).toHaveLength(0);
  });

  it('filters the users of an organization by name or email', async () => {
    const page = await findPage(`/organizations/${platformOrganizationId}/users?search=SUPERADMIN@`);
    expect(page.totalItems).toBe(1);
  });

  it('finds an account request by its code, written as the applicant sees it', async () => {
    const submitted = await request(app.getHttpServer())
      .post('/account-requests/merchant')
      .send({
        businessName: 'Pupusería La Ceibita',
        name: 'Rosa Hernández',
        email: 'rosa@ceibita.test',
        phoneNumber: '+503 7777-6666',
        countryId: await findCountryId(app, 'SV'),
        password: TEST_PASSWORD,
      })
      .expect(201);
    const code = formatRequestCode(submitted.body.code as string).toLowerCase();

    const byCode = await findPage(`/account-requests?search=${code}`);
    expect(byCode.totalItems).toBe(1);
    const drivers = await findPage('/account-requests?type=driver&search=ceibita');
    expect(drivers.totalItems).toBe(0);
  });
});
