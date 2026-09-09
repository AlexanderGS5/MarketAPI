import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

jest.setTimeout(30000);

describe('Categories E2E', () => {
  let app: INestApplication;

  let accessToken: string;
  let categoryId: number;

  const testUser = {
    name: 'Usuario Test Categories',
    email: `categories-${Date.now()}@test.com`,
    username: `categories${Date.now()}`,
    password: 'Password123!',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
      }),
    );

    await app.init();

    // ==========================================
    // CREAR USUARIO DE PRUEBA
    // ==========================================
    const userResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser);

    expect([200, 201]).toContain(userResponse.status);

    // ==========================================
    // LOGIN
    // ==========================================
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        username: testUser.username,
        password: testUser.password,
      });

    // POST /auth/login devuelve 201 por defecto
    expect([200, 201]).toContain(loginResponse.status);

    // Obtener token
    accessToken = loginResponse.body.access_token;

    expect(accessToken).toBeDefined();
    expect(typeof accessToken).toBe('string');
    expect(accessToken.length).toBeGreaterThan(0);
  });

  afterAll(async () => {
    await app.close();
  });

  // ==========================================
  // POST /categories
  // ==========================================
  describe('POST /categories', () => {
    it('debe crear una categoría', async () => {
      const response = await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: `Categoría E2E ${Date.now()}`,
          description: 'Categoría creada para pruebas E2E',
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('name');

      categoryId = response.body.id;
    });

    it('debe rechazar una categoría sin nombre', async () => {
      await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          description: 'Sin nombre',
        })
        .expect(400);
    });

    it('debe rechazar una categoría duplicada', async () => {
      const name = `Categoría duplicada ${Date.now()}`;

      await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name,
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name,
        })
        .expect(409);
    });
  });

  // ==========================================
  // GET /categories
  // ==========================================
  describe('GET /categories', () => {
    it('debe obtener todas las categorías', async () => {
      const response = await request(app.getHttpServer())
        .get('/categories')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  // ==========================================
  // GET /categories/:id
  // ==========================================
  describe('GET /categories/:id', () => {
    it('debe obtener una categoría existente', async () => {
      const response = await request(app.getHttpServer())
        .get(`/categories/${categoryId}`)
        .expect(200);

      expect(response.body.id).toBe(categoryId);
      expect(response.body).toHaveProperty('products');
    });

    it('debe regresar 404 para una categoría inexistente', async () => {
      await request(app.getHttpServer())
        .get('/categories/999999')
        .expect(404);
    });

    it('debe rechazar un id inválido', async () => {
      await request(app.getHttpServer())
        .get('/categories/abc')
        .expect(400);
    });
  });

  // ==========================================
  // PATCH /categories/:id
  // ==========================================
  describe('PATCH /categories/:id', () => {
    it('debe actualizar una categoría', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/categories/${categoryId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          description: 'Descripción actualizada E2E',
        })
        .expect(200);

      expect(response.body.description).toBe(
        'Descripción actualizada E2E',
      );
    });

    it('debe regresar 404 al actualizar una categoría inexistente', async () => {
      await request(app.getHttpServer())
        .patch('/categories/999999')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Categoría inexistente',
        })
        .expect(404);
    });
  });

  // ==========================================
  // DELETE /categories/:id
  // ==========================================
  describe('DELETE /categories/:id', () => {
    it('debe eliminar una categoría', async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/categories')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: `Categoría para eliminar ${Date.now()}`,
        })
        .expect(201);

      const id = createResponse.body.id;

      await request(app.getHttpServer())
        .delete(`/categories/${id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .get(`/categories/${id}`)
        .expect(404);
    });

    it('debe regresar 404 al eliminar una categoría inexistente', async () => {
      await request(app.getHttpServer())
        .delete('/categories/999999')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });
  });
});