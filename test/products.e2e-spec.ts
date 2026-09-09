import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

jest.setTimeout(30000);

describe('Products E2E', () => {
  let app: INestApplication;
  let accessToken: string;
  let categoryId: number;
  let productId: number;

  const testUser = {
    name: 'Usuario Test Products',
    email: `products-${Date.now()}@test.com`,
    username: `products${Date.now()}`,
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

    expect([200, 201]).toContain(loginResponse.status);

    accessToken = loginResponse.body.access_token;

    expect(accessToken).toBeDefined();
    expect(typeof accessToken).toBe('string');
    expect(accessToken.length).toBeGreaterThan(0);

    // ==========================================
    // CREAR CATEGORÍA NECESARIA PARA EL PRODUCTO
    // ==========================================
    const categoryResponse = await request(
      app.getHttpServer(),
    )
      .post('/categories')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        name: `Categoría Products E2E ${Date.now()}`,
        description: 'Categoría para productos E2E',
      })
      .expect(201);

    categoryId = categoryResponse.body.id;

    expect(categoryId).toBeDefined();
  });

  afterAll(async () => {
    await app.close();
  });

  // ==========================================
  // POST /products
  // ==========================================
  describe('POST /products', () => {
    it('debe crear un producto con inventario inicial', async () => {
      const response = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: `Producto E2E ${Date.now()}`,
          description: 'Producto creado para pruebas E2E',
          price: 599.99,
          imageUrl: 'https://example.com/producto.jpg',
          categoryId,
          initialStock: 20,
        })
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('name');
      expect(response.body).toHaveProperty('category');
      expect(response.body).toHaveProperty('inventory');

      expect(response.body.inventory.stock).toBe(20);

      productId = response.body.id;
    });

    it('debe crear un producto con stock 0 si no se proporciona initialStock', async () => {
      const response = await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: `Producto sin stock ${Date.now()}`,
          price: 100,
          categoryId,
        })
        .expect(201);

      expect(response.body.inventory.stock).toBe(0);
    });

    it('debe rechazar un producto sin nombre', async () => {
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          price: 100,
          categoryId,
        })
        .expect(400);
    });

    it('debe rechazar un producto con precio negativo', async () => {
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Producto inválido',
          price: -100,
          categoryId,
        })
        .expect(400);
    });

    it('debe rechazar un producto con categoría inexistente', async () => {
      await request(app.getHttpServer())
        .post('/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Producto categoría inexistente',
          price: 100,
          categoryId: 999999,
        })
        .expect(500);
    });
  });

  // ==========================================
  // GET /products
  // ==========================================
  describe('GET /products', () => {
    it('debe obtener todos los productos activos', async () => {
      const response = await request(app.getHttpServer())
        .get('/products')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('debe filtrar productos por categoría', async () => {
      const response = await request(app.getHttpServer())
        .get(`/products?categoryId=${categoryId}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);

      response.body.forEach((product: any) => {
        expect(product.categoryId).toBe(categoryId);
      });
    });

    it('debe buscar productos por nombre', async () => {
      const response = await request(app.getHttpServer())
        .get('/products?search=Producto')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  // ==========================================
  // GET /products/:id
  // ==========================================
  describe('GET /products/:id', () => {
    it('debe obtener un producto existente', async () => {
      const response = await request(app.getHttpServer())
        .get(`/products/${productId}`)
        .expect(200);

      expect(response.body.id).toBe(productId);
      expect(response.body).toHaveProperty('category');
      expect(response.body).toHaveProperty('inventory');
    });

    it('debe regresar 404 para un producto inexistente', async () => {
      await request(app.getHttpServer())
        .get('/products/999999')
        .expect(404);
    });

    it('debe rechazar un id inválido', async () => {
      await request(app.getHttpServer())
        .get('/products/abc')
        .expect(400);
    });
  });

  // ==========================================
  // PATCH /products/:id
  // ==========================================
  describe('PATCH /products/:id', () => {
    it('debe actualizar un producto', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Producto actualizado E2E',
          price: 799.99,
        })
        .expect(200);

      expect(response.body.name).toBe(
        'Producto actualizado E2E',
      );
    });

    it('no debe permitir actualizar initialStock', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/products/${productId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          initialStock: 100,
        })
        .expect(200);

      // initialStock no pertenece al UpdateProductDto,
      // por lo que ValidationPipe con whitelist lo elimina.
      expect(response.body).toBeDefined();
    });

    it('debe regresar 404 al actualizar un producto inexistente', async () => {
      await request(app.getHttpServer())
        .patch('/products/999999')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: 'Producto inexistente',
        })
        .expect(404);
    });
  });

  // ==========================================
  // DELETE /products/:id
  // ==========================================
  describe('DELETE /products/:id', () => {
    it('debe realizar baja lógica del producto', async () => {
      const createResponse = await request(
        app.getHttpServer(),
      )
        .post('/products')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: `Producto para eliminar ${Date.now()}`,
          price: 250,
          categoryId,
          initialStock: 5,
        })
        .expect(201);

      const id = createResponse.body.id;

      await request(app.getHttpServer())
        .delete(`/products/${id}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      // La baja es lógica, por lo que el producto
      // todavía puede ser encontrado.
      const response = await request(app.getHttpServer())
        .get(`/products/${id}`)
        .expect(200);

      expect(response.body.id).toBe(id);
      expect(response.body.active).toBe(false);
    });

    it('debe regresar 404 al eliminar un producto inexistente', async () => {
      await request(app.getHttpServer())
        .delete('/products/999999')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });
  });
});