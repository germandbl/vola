import { INestApplication } from '@nestjs/common';
import { DRIVER_COUNTRY_REQUIRED_MESSAGE } from '@vola/shared';
import { eq } from 'drizzle-orm';
import { App } from 'supertest/types.js';
import { drivers } from '../src/drivers/drivers.schema.js';
import {
  createMerchantWithBranch,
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

describe('Drivers (integration): the country each driver works in', () => {
  let app: INestApplication<App>;
  let superadminToken: string;
  let platformOrganizationId: number;
  let merchantSetup: MerchantSetup;
  let guatemalanMerchant: MerchantSetup;
  let salvadoranMerchant: MerchantSetup;

  function createDriver(
    email: string,
    fields: { organizationId: number; countryId?: number; merchantIds?: number[] },
  ) {
    return sendAs(app, superadminToken)
      .post('/drivers')
      .send({
        name: 'Luis Motorista',
        email,
        phoneNumber: '+50477776666',
        password: TEST_PASSWORD,
        merchantIds: [merchantSetup.merchantId],
        ...fields,
      });
  }

  async function findDriverCountryId(driverId: number): Promise<number> {
    const [driver] = await getDatabase(app)
      .select({ countryId: drivers.countryId })
      .from(drivers)
      .where(eq(drivers.id, driverId));
    return driver.countryId;
  }

  beforeAll(async () => {
    app = await createTestApp();
    await resetDatabase(app);
    ({ platformOrganizationId } = await createSuperadmin(app));
    superadminToken = await logIn(app, SUPERADMIN_EMAIL);
    merchantSetup = await createMerchantWithBranch(app, superadminToken, 'Baleadas Doña Mary');
    guatemalanMerchant = await createMerchantWithBranch(app, superadminToken, 'Café Las Lomas', 'GT');
    salvadoranMerchant = await createMerchantWithBranch(
      app,
      superadminToken,
      'Pupusería La Ceibita',
      'SV',
    );
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates Volá! drivers in different countries, although Volá! has no country', async () => {
    const guatemalaId = await findCountryId(app, 'GT');
    const elSalvadorId = await findCountryId(app, 'SV');

    const inGuatemala = await createDriver('karla@vola.test', {
      organizationId: platformOrganizationId,
      countryId: guatemalaId,
      merchantIds: [guatemalanMerchant.merchantId],
    }).expect(201);
    const inElSalvador = await createDriver('mario@vola.test', {
      organizationId: platformOrganizationId,
      countryId: elSalvadorId,
      merchantIds: [salvadoranMerchant.merchantId],
    }).expect(201);

    expect(await findDriverCountryId(inGuatemala.body.id as number)).toBe(guatemalaId);
    expect(await findDriverCountryId(inElSalvador.body.id as number)).toBe(elSalvadorId);
  });

  it('lets a Volá! driver serve only merchants of the country of the driver', async () => {
    const outOfCountry = await createDriver('ana@vola.test', {
      organizationId: platformOrganizationId,
      countryId: await findCountryId(app, 'GT'),
      merchantIds: [guatemalanMerchant.merchantId, merchantSetup.merchantId],
    }).expect(400);
    expect(outOfCountry.body.issues).toEqual([
      { path: ['merchantIds'], message: 'Un motorista de Volá! solo atiende comercios de su país.' },
    ]);

    const driver = await createDriver('ana@vola.test', {
      organizationId: platformOrganizationId,
      countryId: await findCountryId(app, 'GT'),
      merchantIds: [guatemalanMerchant.merchantId],
    }).expect(201);
    await sendAs(app, superadminToken)
      .put(`/drivers/${driver.body.id}/merchants`)
      .send({ merchantIds: [salvadoranMerchant.merchantId] })
      .expect(400);
  });

  it('asks for the country of a Volá! driver', async () => {
    const response = await createDriver('sin-pais@vola.test', {
      organizationId: platformOrganizationId,
    }).expect(400);
    expect(response.body.issues).toEqual([
      { path: ['countryId'], message: DRIVER_COUNTRY_REQUIRED_MESSAGE },
    ]);
  });

  it('puts a client driver in the country of the client, whatever country is sent', async () => {
    const driver = await createDriver('pedro@baleadas.test', {
      organizationId: merchantSetup.organizationId,
      countryId: await findCountryId(app, 'GT'),
    }).expect(201);

    expect(await findDriverCountryId(driver.body.id as number)).toBe(
      await findCountryId(app, 'HN'),
    );
  });

  it('does not let the superadmin give Volá! a country', async () => {
    await sendAs(app, superadminToken)
      .patch(`/organizations/${platformOrganizationId}`)
      .send({ name: 'Volá!', countryId: await findCountryId(app, 'HN') })
      .expect(400);
  });
});
