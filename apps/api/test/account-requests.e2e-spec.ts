import { INestApplication } from '@nestjs/common';
import {
  AccountRequestStatus,
  DriverDocumentKind,
  RoleName,
} from '@vola/shared';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { sendAs } from './support/delivery-setup.js';
import { FAKE_STORAGE_URL } from './support/fake-document-storage.js';
import {
  SUPERADMIN_EMAIL,
  TEST_PASSWORD,
  createSuperadmin,
  createTestApp,
  findCountryId,
  getDocumentStorage,
  getEmailService,
  logIn,
  resetDatabase,
} from './support/test-app.js';

const MERCHANT_EMAIL = 'tere@baleadas.test';
const DRIVER_EMAIL = 'luis@gmail.test';
const OTHER_DRIVER_EMAIL = 'karla@gmail.test';
const IDENTITY_PDF = Buffer.from('%PDF-1.4 documento de identidad');
const LICENSE_PDF = Buffer.from('%PDF-1.4 licencia de conducir');

describe('Account requests (integration): asking for an account and checking its status', () => {
  let app: INestApplication<App>;
  let superadminToken: string;
  let countryId: number;

  function submitMerchantRequest(email = MERCHANT_EMAIL) {
    return request(app.getHttpServer())
      .post('/account-requests/merchant')
      .send({
        businessName: 'Baleadas Doña Tere',
        name: 'Teresa Flores',
        email,
        phoneNumber: '+504 8888-7777',
        countryId,
        password: TEST_PASSWORD,
      });
  }

  function submitDriverRequest(documents: DriverDocumentKind[], email = DRIVER_EMAIL) {
    const submission = request(app.getHttpServer())
      .post('/account-requests/driver')
      .field('name', 'Luis Martínez')
      .field('email', email)
      .field('phoneNumber', '+50499998888')
      .field('countryId', String(countryId))
      .field('password', TEST_PASSWORD);
    if (documents.includes(DriverDocumentKind.IdentityDocument)) {
      submission.attach(DriverDocumentKind.IdentityDocument, IDENTITY_PDF, {
        filename: 'dni.pdf',
        contentType: 'application/pdf',
      });
    }
    if (documents.includes(DriverDocumentKind.DriverLicense)) {
      submission.attach(DriverDocumentKind.DriverLicense, LICENSE_PDF, {
        filename: 'licencia.pdf',
        contentType: 'application/pdf',
      });
    }
    return submission;
  }

  function findStatus(code: string) {
    return request(app.getHttpServer()).get(`/account-requests/status/${code}`);
  }

  async function findPendingRequestId(email: string): Promise<number> {
    const pending = await sendAs(app, superadminToken).get('/account-requests').expect(200);
    const found = (pending.body.items as { id: number; email: string }[]).find(
      (item) => item.email === email,
    );
    if (!found) throw new Error(`No pending request for ${email}`);
    return found.id;
  }

  beforeAll(async () => {
    app = await createTestApp();
    await resetDatabase(app);
    await createSuperadmin(app);
    superadminToken = await logIn(app, SUPERADMIN_EMAIL);
    countryId = await findCountryId(app, 'HN');
  });

  afterAll(async () => {
    await app.close();
  });

  it('approves a merchant request and lets its owner log in as administrator', async () => {
    const submitted = await submitMerchantRequest().expect(201);
    const code = submitted.body.code as string;

    const pending = await findStatus(code.toLowerCase()).expect(200);
    expect(pending.body).toMatchObject({
      status: AccountRequestStatus.Pending,
      firstName: 'Teresa',
      reviewedAt: null,
    });
    expect(pending.body).not.toHaveProperty('email');

    const duplicate = await submitMerchantRequest().expect(400);
    expect(duplicate.body.issues[0].path).toEqual(['email']);

    const requestId = await findPendingRequestId(MERCHANT_EMAIL);
    await sendAs(app, superadminToken).post(`/account-requests/${requestId}/approval`).expect(204);
    await sendAs(app, superadminToken).post(`/account-requests/${requestId}/approval`).expect(409);

    const approved = await findStatus(code).expect(200);
    expect(approved.body.status).toBe(AccountRequestStatus.Approved);
    const [approvalEmail] = getEmailService(app).findSentTo(MERCHANT_EMAIL);
    expect(approvalEmail.subject).toBe('Tu cuenta de Volá! ya está lista');
    expect(approvalEmail.text).toContain('/login');

    const merchantToken = await logIn(app, MERCHANT_EMAIL);
    const me = await sendAs(app, merchantToken).get('/auth/me').expect(200);
    expect(me.body.role).toBe(RoleName.Administrator);
    const organization = await sendAs(app, merchantToken)
      .get(`/organizations/${me.body.organizationId}`)
      .expect(200);
    expect(organization.body).toMatchObject({ name: 'Baleadas Doña Tere', countryId });

    await submitMerchantRequest().expect(400);
  });

  it('asks for every driver document before saving the request', async () => {
    const response = await submitDriverRequest([DriverDocumentKind.IdentityDocument]).expect(400);
    expect(response.body.issues).toEqual([
      { path: [DriverDocumentKind.DriverLicense], message: 'Subí este documento.' },
    ]);
  });

  it('rejects a file whose content does not match the type it claims', async () => {
    const response = await request(app.getHttpServer())
      .post('/account-requests/driver')
      .field('name', 'Luis Martínez')
      .field('email', DRIVER_EMAIL)
      .field('phoneNumber', '+50499998888')
      .field('countryId', String(countryId))
      .field('password', TEST_PASSWORD)
      .attach(DriverDocumentKind.IdentityDocument, IDENTITY_PDF, {
        filename: 'dni.pdf',
        contentType: 'application/pdf',
      })
      .attach(DriverDocumentKind.DriverLicense, Buffer.from('<script>alert(1)</script>'), {
        filename: 'licencia.pdf',
        contentType: 'application/pdf',
      })
      .expect(400);
    expect(response.body.issues).toEqual([
      {
        path: [DriverDocumentKind.DriverLicense],
        message: 'El archivo no es una foto JPG o PNG ni un PDF. Subí otro archivo.',
      },
    ]);
  });

  it('lets the superadmin see the documents, reject with a reason and the driver apply again', async () => {
    const submitted = await submitDriverRequest(Object.values(DriverDocumentKind)).expect(201);
    const code = submitted.body.code as string;
    const requestId = await findPendingRequestId(DRIVER_EMAIL);

    const detail = await sendAs(app, superadminToken).get(`/account-requests/${requestId}`).expect(200);
    expect(detail.body.documents).toHaveLength(2);
    const license = (detail.body.documents as { id: number; kind: string }[]).find(
      (document) => document.kind === DriverDocumentKind.DriverLicense,
    );
    const download = await sendAs(app, superadminToken)
      .get(`/account-requests/${requestId}/documents/${license?.id}`)
      .expect(200);
    const storageKey = (download.body.url as string).replace(FAKE_STORAGE_URL, '');
    expect(storageKey).toMatch(new RegExp(`^account-requests/${code}/driver_license-`));
    const stored = getDocumentStorage(app).documents.get(storageKey);
    expect(stored?.content.equals(LICENSE_PDF)).toBe(true);
    expect(stored?.contentType).toBe('application/pdf');

    await sendAs(app, superadminToken)
      .post(`/account-requests/${requestId}/rejection`)
      .send({ reason: ' ' })
      .expect(400);
    await sendAs(app, superadminToken)
      .post(`/account-requests/${requestId}/rejection`)
      .send({ reason: 'La licencia está vencida.' })
      .expect(204);

    const rejected = await findStatus(code).expect(200);
    expect(rejected.body).toMatchObject({
      status: AccountRequestStatus.Rejected,
      rejectionReason: 'La licencia está vencida.',
    });
    const [rejectionEmail] = getEmailService(app).findSentTo(DRIVER_EMAIL);
    expect(rejectionEmail.text).toContain('Motivo: La licencia está vencida.');
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: DRIVER_EMAIL, password: TEST_PASSWORD })
      .expect(401);

    await submitDriverRequest(Object.values(DriverDocumentKind)).expect(201);
  });

  it('saves nothing and leaves no files in the bucket when an upload fails', async () => {
    const storage = getDocumentStorage(app);
    const filesBefore = storage.documents.size;
    storage.failAfterUploads(1);

    await submitDriverRequest(Object.values(DriverDocumentKind), OTHER_DRIVER_EMAIL).expect(500);

    expect(storage.documents.size).toBe(filesBefore);
    const pending = await sendAs(app, superadminToken).get('/account-requests').expect(200);
    const emails = (pending.body.items as { email: string }[]).map((item) => item.email);
    expect(emails).not.toContain(OTHER_DRIVER_EMAIL);
  });

  it('creates a Volá! driver profile when a driver request is approved, even if the email fails', async () => {
    const requestId = await findPendingRequestId(DRIVER_EMAIL);
    getEmailService(app).failNextSend();
    await sendAs(app, superadminToken).post(`/account-requests/${requestId}/approval`).expect(204);

    const driverToken = await logIn(app, DRIVER_EMAIL);
    const profile = await sendAs(app, driverToken).get('/drivers/me').expect(200);
    expect(profile.body).toMatchObject({ email: DRIVER_EMAIL, isAvailable: false });
  });

  it('keeps the review for the superadmin only', async () => {
    const merchantToken = await logIn(app, MERCHANT_EMAIL);
    await sendAs(app, merchantToken).get('/account-requests').expect(403);
    await sendAs(app, merchantToken).post('/account-requests/1/approval').expect(403);
    await request(app.getHttpServer()).get('/account-requests').expect(401);
  });

  it('answers 404 for an unknown code and 400 for a malformed one', async () => {
    await findStatus('K7M2P9QX').expect(404);
    await findStatus('no-es-un-codigo').expect(400);
  });
});
