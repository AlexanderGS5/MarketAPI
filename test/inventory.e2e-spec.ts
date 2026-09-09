import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import * as bcrypt from 'bcrypt';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';

describe('Inventory E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;
  let productId: number | undefined;
  let categoryId: number | undefined;

  const testUser = {
    username: 'e2e_inventory_user',
    password: 'Password123',
  };

  const testCategoryName = 'Categoria E2E Inventory';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    prisma = app.get(PrismaService);

    // Auto-limpieza: por si una corrida anterior falló a medias y dejó
    // datos de prueba sin borrar, los quitamos antes de empezar.
    const leftoverProduct = await prisma.product.findFirst({
      where: { name: 'Producto E2E Inventory' },
    });
    if (leftoverProduct) {
      await prisma.inventory.deleteMany({
        where: { productId: leftoverProduct.id },
      });
      await prisma.product.deleteMany({ where: { id: leftoverProduct.id } });
    }
    await prisma.category.deleteMany({ where: { name: testCategoryName } });
    await prisma.user.deleteMany({ where: { username: testUser.username } });

    // Usuario para autenticar las peticiones (Inventory requiere estar logueado)
    const hashed = await bcrypt.hash(testUser.password, 10);
    await prisma.user.create({
      data: {
        username: testUser.username,
        email: 'inventory_e2e@marketapi.com',
        password: hashed,
        name: 'Usuario Inventory E2E',
        role: 'user',
        active: true,
      },
    });

    // Product requiere una categoría: la creamos (o reusamos si ya existe de una corrida previa)
    // AJUSTA los campos aquí si tu modelo Category tiene otros campos obligatorios (revisa schema.prisma)
    const category = await prisma.category.upsert({
      where: { name: testCategoryName },
      update: {},
      create: { name: testCategoryName },
    });
    categoryId = category.id;

    // Producto + inventario de prueba
    const product = await prisma.product.create({
      data: {
        name: 'Producto E2E Inventory',
        price: 100,
        category: { connect: { id: categoryId } },
      },
    });
    productId = product.id;
    await prisma.inventory.create({
      data: { productId, stock: 10 },
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send(testUser);
    token = loginResponse.body.access_token;
  });

  afterAll(async () => {
    // Guardas de seguridad: solo borramos si el id realmente se creó.
    // Así, si beforeAll falla a medias, este cleanup NUNCA borra de más.
    if (productId) {
      await prisma.inventory.deleteMany({ where: { productId } });
      await prisma.product.deleteMany({ where: { id: productId } });
    }
    if (categoryId) {
      await prisma.category.deleteMany({ where: { id: categoryId } });
    }
    if (testUser.username) {
      await prisma.user.deleteMany({ where: { username: testUser.username } });
    }
    await app.close();
  });

  describe('GET /inventory/:productId', () => {
    it('flujo normal: regresa el inventario del producto', async () => {
      const response = await request(app.getHttpServer())
        .get(`/inventory/${productId}`)
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.stock).toBe(10);
    });

    it('flujo anormal: producto inexistente devuelve 404', async () => {
      await request(app.getHttpServer())
        .get('/inventory/999999')
        .set('Authorization', `Bearer ${token}`)
        .expect(404);
    });

    it('flujo anormal: sin token devuelve 401', async () => {
      await request(app.getHttpServer())
        .get(`/inventory/${productId}`)
        .expect(401);
    });
  });

  describe('GET /inventory/low-stock', () => {
    it('flujo normal: regresa productos con stock bajo el umbral', async () => {
      const response = await request(app.getHttpServer())
        .get('/inventory/low-stock?threshold=15')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      const found = response.body.find((i: any) => i.productId === productId);
      expect(found).toBeDefined();
    });
  });

  describe('PATCH /inventory/:productId', () => {
    it('flujo normal: incrementa el stock correctamente', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/inventory/${productId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ quantity: 5, operation: 'increase' })
        .expect(200);

      expect(response.body.stock).toBe(15);
    });

    it('flujo anormal: salida mayor al stock disponible devuelve 400', async () => {
      await request(app.getHttpServer())
        .patch(`/inventory/${productId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ quantity: 999, operation: 'decrease' })
        .expect(400);
    });

    it('flujo anormal: DTO inválido (operation fuera de rango) devuelve 400', async () => {
      await request(app.getHttpServer())
        .patch(`/inventory/${productId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ quantity: 5, operation: 'invalida' })
        .expect(400);
    });
  });
});