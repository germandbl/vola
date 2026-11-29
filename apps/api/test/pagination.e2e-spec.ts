import { INestApplication } from '@nestjs/common';
import { PAGE_SIZE } from '@vola/shared';
import { App } from 'supertest/types.js';
import { createMerchantWithBranch, sendAs } from './support/delivery-setup.js';
import {
  SUPERADMIN_EMAIL,
  createSuperadmin,
  createTestApp,
  logIn,
  resetDatabase,
} from './support/test-app.js';

const EXTRA_MERCHANTS = 1;

describe('Pagination (integration): lists that used to come whole', () => {
  let app: INestApplication<App>;
  let superadminToken: string;

  beforeAll(async () => {
    app = await createTestApp();
    await resetDatabase(app);
    await createSuperadmin(app);
    superadminToken = await logIn(app, SUPERADMIN_EMAIL);
  });

  afterAll(async () => {
    await app.close();
  });

  it('pages the merchants of an organization and the branches of a merchant', async () => {
    const superadmin = sendAs(app, superadminToken);
    const { organizationId, merchantId } = await createMerchantWithBranch(
      app,
      superadminToken,
      'Baleadas Doña Mary',
    );
    for (let index = 1; index <= PAGE_SIZE - 1 + EXTRA_MERCHANTS; index++) {
      await superadmin
        .post(`/organizations/${organizationId}/merchants`)
        .send({
          name: `Comercio ${String(index).padStart(2, '0')}`,
          contactName: 'Teresa Flores',
          contactEmail: 'tere@baleadas.test',
          contactPhone: '+50488887777',
        })
        .expect(201);
    }

    const firstPage = await superadmin.get(`/organizations/${organizationId}/merchants`).expect(200);
    expect(firstPage.body).toMatchObject({ totalItems: PAGE_SIZE + EXTRA_MERCHANTS, totalPages: 2 });
    expect(firstPage.body.items).toHaveLength(PAGE_SIZE);
    const secondPage = await superadmin
      .get(`/organizations/${organizationId}/merchants?page=2`)
      .expect(200);
    expect(secondPage.body.items).toHaveLength(EXTRA_MERCHANTS);

    const branches = await superadmin.get(`/merchants/${merchantId}/branches`).expect(200);
    expect(branches.body).toMatchObject({ totalItems: 1, totalPages: 1 });
  });

  it('answers the pending lists as pages even when they are empty', async () => {
    const superadmin = sendAs(app, superadminToken);
    for (const path of [
      '/drivers',
      '/settlements/drivers',
      '/settlements/merchants',
      '/invoices/pending',
      '/invoices/software/pending',
    ]) {
      const response = await superadmin.get(path).expect(200);
      expect(response.body).toMatchObject({ page: 1, totalPages: 1 });
    }
  });
});
