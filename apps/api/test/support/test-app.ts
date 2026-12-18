import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { OrganizationType, RoleName } from '@vola/shared';
import { eq, sql } from 'drizzle-orm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../../src/app.module.js';
import { hashPassword } from '../../src/auth/passwords.js';
import { countries } from '../../src/countries/countries.schema.js';
import { DATABASE, type Database } from '../../src/database/database.module.js';
import { DocumentStorageService } from '../../src/document-storage/document-storage.service.js';
import { EmailService } from '../../src/emails/email.service.js';
import { organizations } from '../../src/organizations/organizations.schema.js';
import { roles } from '../../src/roles/roles.schema.js';
import { users } from '../../src/users/users.schema.js';
import { FakeDocumentStorage } from './fake-document-storage.js';
import { FakeEmailService } from './fake-email-service.js';

export const TEST_PASSWORD = 'motorista-veloz';
export const SUPERADMIN_EMAIL = 'superadmin@vola.test';

const LOCAL_DATABASE_HOSTS = ['localhost', '127.0.0.1'];

// Las pruebas borran todas las tablas: si DATABASE_URL apunta a Railway, se perderían los datos reales.
function assertDatabaseIsLocal(): void {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      'DATABASE_URL is not defined. Point it to a local test database, e.g. postgres://postgres:postgres@localhost:55432/vola_test',
    );
  }
  const { hostname } = new URL(databaseUrl);
  if (!LOCAL_DATABASE_HOSTS.includes(hostname)) {
    throw new Error(
      `The tests wipe the database and only run against localhost, not ${hostname}`,
    );
  }
}

export async function createTestApp(): Promise<INestApplication<App>> {
  assertDatabaseIsLocal();
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(DocumentStorageService)
    .useValue(new FakeDocumentStorage())
    .overrideProvider(EmailService)
    .useValue(new FakeEmailService())
    .compile();
  const app = moduleFixture.createNestApplication();
  await app.init();
  return app;
}

export function getDatabase(app: INestApplication<App>): Database {
  return app.get<Database>(DATABASE);
}

export function getDocumentStorage(app: INestApplication<App>): FakeDocumentStorage {
  return app.get<FakeDocumentStorage>(DocumentStorageService);
}

export function getEmailService(app: INestApplication<App>): FakeEmailService {
  return app.get<FakeEmailService>(EmailService);
}

// Roles, permisos por rol y países vienen de las migraciones y se quedan; lo demás cuelga de organizations.
export async function resetDatabase(app: INestApplication<App>): Promise<void> {
  await getDatabase(app).execute(
    sql`TRUNCATE organizations RESTART IDENTITY CASCADE`,
  );
}

export async function findCountryId(
  app: INestApplication<App>,
  code: string,
): Promise<number> {
  const [country] = await getDatabase(app)
    .select({ id: countries.id })
    .from(countries)
    .where(eq(countries.code, code));
  return country.id;
}

// El superadmin no se crea por la API, igual que en producción (lo crea el script db:create-superadmin).
export async function createSuperadmin(
  app: INestApplication<App>,
): Promise<{ platformOrganizationId: number }> {
  const database = getDatabase(app);
  const [platform] = await database
    .insert(organizations)
    .values({ name: 'Volá!', type: OrganizationType.Platform })
    .returning({ id: organizations.id });
  const [superadminRole] = await database
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.name, RoleName.Superadmin));
  await database.insert(users).values({
    name: 'Ana Superadmin',
    email: SUPERADMIN_EMAIL,
    phoneNumber: '+50499990000',
    passwordHash: await hashPassword(TEST_PASSWORD),
    roleId: superadminRole.id,
    organizationId: platform.id,
  });
  return { platformOrganizationId: platform.id };
}

export async function logIn(
  app: INestApplication<App>,
  email: string,
  password = TEST_PASSWORD,
): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/auth/login')
    .send({ email, password })
    .expect(200);
  return (response.body as { token: string }).token;
}
