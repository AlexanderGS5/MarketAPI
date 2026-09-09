import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../src/modules/users/users.service';
import { PrismaService } from '../src/prisma/prisma.service';

// bcrypt hace operaciones reales de hashing/comparación; en pruebas unitarias
// lo simulamos para no depender de tiempos de cómputo reales.
jest.mock('bcrypt');

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
      update: jest.Mock;
      findMany: jest.Mock;
    };
  };

  const regularUser = {
    id: 1,
    name: 'Ana',
    email: 'ana@correo.com',
    username: 'ana01',
    role: 'user',
    active: true,
    image: null,
    createdAt: new Date(),
    password: 'hashed-actual-password',
  };

  const adminUser = { ...regularUser, id: 2, role: 'admin' };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [UsersService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getProfile', () => {
    it('debe regresar el perfil cuando el usuario existe', async () => {
      prisma.user.findUnique.mockResolvedValue(regularUser);

      const result = await service.getProfile(1);

      expect(result).toEqual(regularUser);
    });

    it('debe lanzar NotFoundException si el usuario no existe (flujo anormal)', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(service.getProfile(999)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateProfile', () => {
    it('debe actualizar y regresar el perfil (flujo normal)', async () => {
      prisma.user.findUnique.mockResolvedValue(regularUser);
      const updated = { ...regularUser, name: 'Ana María' };
      prisma.user.update.mockResolvedValue(updated);

      const result = await service.updateProfile(1, { name: 'Ana María' });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { name: 'Ana María' },
        select: expect.any(Object),
      });
      expect(result.name).toBe('Ana María');
    });

    it('debe lanzar NotFoundException si el usuario no existe (flujo anormal)', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.updateProfile(999, { name: 'X' }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('changePassword', () => {
    it('debe actualizar la contraseña cuando la actual es correcta (flujo normal)', async () => {
      prisma.user.findUnique.mockResolvedValue(regularUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (bcrypt.hash as jest.Mock).mockResolvedValue('nuevo-hash');
      prisma.user.update.mockResolvedValue({});

      const result = await service.changePassword(1, {
        currentPassword: 'actual123',
        newPassword: 'nueva123',
      });

      expect(bcrypt.compare).toHaveBeenCalledWith(
        'actual123',
        regularUser.password,
      );
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { password: 'nuevo-hash' },
      });
      expect(result).toEqual({ message: 'Contraseña actualizada correctamente' });
    });

    it('debe lanzar BadRequestException si la contraseña actual no coincide (flujo anormal)', async () => {
      prisma.user.findUnique.mockResolvedValue(regularUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(
        service.changePassword(1, {
          currentPassword: 'incorrecta',
          newPassword: 'nueva123',
        }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('debe lanzar NotFoundException si el usuario no existe (flujo anormal)', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.changePassword(999, {
          currentPassword: 'x',
          newPassword: 'y123456',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('debe regresar el listado cuando el solicitante es admin (flujo normal)', async () => {
      prisma.user.findUnique.mockResolvedValue(adminUser);
      prisma.user.findMany.mockResolvedValue([regularUser, adminUser]);

      const result = await service.findAll(2);

      expect(result).toHaveLength(2);
    });

    it('debe lanzar ForbiddenException si el solicitante no es admin (flujo anormal - permisos)', async () => {
      prisma.user.findUnique.mockResolvedValue(regularUser);

      await expect(service.findAll(1)).rejects.toThrow(ForbiddenException);
      expect(prisma.user.findMany).not.toHaveBeenCalled();
    });
  });

  describe('deactivate', () => {
    it('debe desactivar al usuario cuando el solicitante es admin (flujo normal)', async () => {
      prisma.user.findUnique
        .mockResolvedValueOnce(adminUser) // assertAdmin
        .mockResolvedValueOnce(regularUser); // usuario a desactivar
      prisma.user.update.mockResolvedValue({ ...regularUser, active: false });

      const result = await service.deactivate(2, 1);

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { active: false },
        select: expect.any(Object),
      });
      expect(result.active).toBe(false);
    });

    it('debe lanzar ForbiddenException si el solicitante no es admin (flujo anormal - permisos)', async () => {
      prisma.user.findUnique.mockResolvedValue(regularUser);

      await expect(service.deactivate(1, 5)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('debe lanzar NotFoundException si el usuario a desactivar no existe (flujo anormal)', async () => {
      prisma.user.findUnique
        .mockResolvedValueOnce(adminUser)
        .mockResolvedValueOnce(null);

      await expect(service.deactivate(2, 999)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});