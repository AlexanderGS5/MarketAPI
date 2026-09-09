import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import * as bcrypt from 'bcrypt';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';

// Ejercicio #2: caso de prueba E2E mostrado en la sesión
// Flujo: un usuario inicia sesión (login) y luego accede a su perfil con el token recibido.
describe('Auth E2E - login y acceso a perfil (Ejercicio #2)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const testUser = {
    username: 'e2e_ejercicio2',
    email: 'ejercicio2@marketapi.com',
    password: 'Password123',
    name: 'Usuario Ejercicio 2',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    // Reflejamos la misma configuración global que usa main.ts
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    prisma = app.get(PrismaService);

    // Preparamos un usuario de prueba directamente en la base para no depender
    // del endpoint de registro en este caso de prueba
    const hashed = await bcrypt.hash(testUser.password, 10);
    await prisma.user.create({
      data: {
        username: testUser.username,
        email: testUser.email,
        password: hashed,
        name: testUser.name,
        role: 'user',
        active: true,
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { username: testUser.username } });
    await app.close();
  });

  it('flujo normal: login exitoso devuelve un access_token', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: testUser.username, password: testUser.password })
      .expect(201);

    expect(response.body).toHaveProperty('access_token');
    expect(typeof response.body.access_token).toBe('string');
  });

  it('flujo normal: con el token del login se puede acceder al perfil', async () => {
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: testUser.username, password: testUser.password })
      .expect(201);

    const token = loginResponse.body.access_token;

    const profileResponse = await request(app.getHttpServer())
      .get('/auth/profile')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(profileResponse.body.username).toBe(testUser.username);
  });

  it('flujo anormal: login con contraseña incorrecta devuelve 401', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: testUser.username, password: 'incorrecta' })
      .expect(401);
  });

  it('flujo anormal: acceder al perfil sin token devuelve 401', async () => {
    await request(app.getHttpServer()).get('/auth/profile').expect(401);
  });
});