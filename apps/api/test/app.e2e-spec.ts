import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('/health (GET) answers JSON when the database responds', async () => {
    const response = await request(app.getHttpServer()).get('/health').expect(200);

    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toMatchObject({ status: 'ok', database: 'ok' });
  });

  afterEach(async () => {
    await app.close();
  });
});
