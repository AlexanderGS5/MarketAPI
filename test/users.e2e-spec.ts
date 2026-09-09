import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import * as bcrypt from 'bcrypt';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';

describe('Users E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let userToken: string;
  let adminToken: string;
  let regularUserId: number;
  let adminUserId: number;

  const regular = {
    username: 'e2e_users_regular',
    password: 'Password123',
  };
  const admin = {
    username: 'e2e_users_admin',
    password: 'Password123',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();

    prisma = app.get(PrismaService);

    const hashed = await bcrypt.hash(regular.password, 10);
    const regularRecord = await prisma.user.create({
      data: {
        username: regular.username,
        email: 'users_e2e_regular@marketapi.com',
        password: hashed,
        name: 'Usuario Regular E2E',
        role: 'user',
        active: true,
      },
    });
    regularUserId = regularRecord.id;

    const adminRecord = await prisma.user.create({
      data: {
        username: admin.username,
        email: 'users_e2e_admin@marketapi.com',
        password: hashed,
        name: 'Usuario Admin E2E',
        role: 'admin',
        active: true,
      },
    });
    adminUserId = adminRecord.id;

    const regularLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send(regular);
    userToken = regularLogin.body.access_token;

    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send(admin);
    adminToken = adminLogin.body.access_token;
  });

  afterAll(async () => {
    // Guarda de seguridad: solo borramos por username exacto (nunca undefined),
    // así que aunque beforeAll falle a medias, esto no puede borrar de más.
    if (regular.username && admin.username) {
      await prisma.user.deleteMany({
        where: { username: { in: [regular.username, admin.username] } },
      });
    }
    await app.close();
  });

  describe('GET /users/me', () => {
    it('flujo normal: regresa el perfil del usuario autenticado', async () => {
      const response = await request(app.getHttpServer())
        .get('/users/me')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.username).toBe(regular.username);
    });

    it('flujo anormal: sin token devuelve 401', async () => {
      await request(app.getHttpServer()).get('/users/me').expect(401);
    });
  });

  describe('PATCH /users/me', () => {
    it('flujo normal: actualiza el nombre del perfil', async () => {
      const response = await request(app.getHttpServer())
        .patch('/users/me')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Nombre Actualizado' })
        .expect(200);

      expect(response.body.name).toBe('Nombre Actualizado');
    });

    it('flujo anormal: email con formato inválido devuelve 400', async () => {
      await request(app.getHttpServer())
        .patch('/users/me')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ email: 'no-es-un-correo' })
        .expect(400);
    });
  });

  describe('PATCH /users/me/password', () => {
    it('flujo anormal: contraseña actual incorrecta devuelve 400', async () => {
      await request(app.getHttpServer())
        .patch('/users/me/password')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ currentPassword: 'incorrecta', newPassword: 'nueva12345' })
        .expect(400);
    });

    it('flujo normal: cambia la contraseña con la contraseña actual correcta', async () => {
      await request(app.getHttpServer())
        .patch('/users/me/password')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ currentPassword: regular.password, newPassword: 'nuevaClave123' })
        .expect(200);

      // Verificamos que ya se puede iniciar sesión con la nueva contraseña
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ username: regular.username, password: 'nuevaClave123' })
        .expect(201);
    });
  });

  describe('GET /users (solo admin)', () => {
    it('flujo normal: un admin puede listar usuarios', async () => {
      const response = await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
    });

    it('flujo anormal: un usuario normal no puede listar usuarios (403)', async () => {
      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });
  });

  describe('PATCH /users/:id/deactivate (solo admin)', () => {
    it('flujo anormal: un usuario normal no puede desactivar cuentas (403)', async () => {
      await request(app.getHttpServer())
        .patch(`/users/${adminUserId}/deactivate`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('flujo normal: un admin puede desactivar a otro usuario', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/users/${regularUserId}/deactivate`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.active).toBe(false);
    });
  });
});