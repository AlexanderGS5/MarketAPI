import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InventoryService } from '../src/modules/inventory/inventory.service';
import { PrismaService } from '../src/prisma/prisma.service';

describe('InventoryService', () => {
  let service: InventoryService;
  let prisma: {
    inventory: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(async () => {
    // Mock de Prisma: no tocamos la base de datos real, solo simulamos sus respuestas
    prisma = {
      inventory: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InventoryService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<InventoryService>(InventoryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findByProduct', () => {
    it('debe regresar el inventario cuando el producto existe', async () => {
      const inventoryRecord = { productId: 1, stock: 10, product: { id: 1, name: 'Mouse' } };
      prisma.inventory.findUnique.mockResolvedValue(inventoryRecord);

      const result = await service.findByProduct(1);

      expect(result).toEqual(inventoryRecord);
      expect(prisma.inventory.findUnique).toHaveBeenCalledWith({
        where: { productId: 1 },
        include: { product: true },
      });
    });

    it('debe lanzar NotFoundException cuando el producto no tiene inventario', async () => {
      prisma.inventory.findUnique.mockResolvedValue(null);

      await expect(service.findByProduct(99)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('findLowStock', () => {
    it('debe usar el umbral por defecto (5) cuando no se especifica', async () => {
      prisma.inventory.findMany.mockResolvedValue([]);

      await service.findLowStock();

      expect(prisma.inventory.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { stock: { lte: 5 } },
        }),
      );
    });

    it('debe usar el umbral proporcionado por el usuario', async () => {
      prisma.inventory.findMany.mockResolvedValue([]);

      await service.findLowStock(20);

      expect(prisma.inventory.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { stock: { lte: 20 } },
        }),
      );
    });

    it('debe regresar los productos ordenados por stock ascendente', async () => {
      const lowStockItems = [
        { productId: 2, stock: 1 },
        { productId: 3, stock: 4 },
      ];
      prisma.inventory.findMany.mockResolvedValue(lowStockItems);

      const result = await service.findLowStock(5);

      expect(result).toEqual(lowStockItems);
    });
  });

  describe('adjustStock', () => {
    it('debe incrementar el stock correctamente (flujo normal - entrada)', async () => {
      prisma.inventory.findUnique.mockResolvedValue({
        productId: 1,
        stock: 10,
        product: {},
      });
      prisma.inventory.update.mockResolvedValue({ productId: 1, stock: 15 });

      const result = await service.adjustStock(1, {
        quantity: 5,
        operation: 'increase',
      });

      expect(prisma.inventory.update).toHaveBeenCalledWith({
        where: { productId: 1 },
        data: { stock: 15 },
      });
      expect(result.stock).toBe(15);
    });

    it('debe decrementar el stock correctamente (flujo normal - salida)', async () => {
      prisma.inventory.findUnique.mockResolvedValue({
        productId: 1,
        stock: 10,
        product: {},
      });
      prisma.inventory.update.mockResolvedValue({ productId: 1, stock: 7 });

      const result = await service.adjustStock(1, {
        quantity: 3,
        operation: 'decrease',
      });

      expect(prisma.inventory.update).toHaveBeenCalledWith({
        where: { productId: 1 },
        data: { stock: 7 },
      });
      expect(result.stock).toBe(7);
    });

    it('debe lanzar BadRequestException si la salida deja el stock en negativo (flujo anormal)', async () => {
      prisma.inventory.findUnique.mockResolvedValue({
        productId: 1,
        stock: 2,
        product: {},
      });

      await expect(
        service.adjustStock(1, { quantity: 5, operation: 'decrease' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.inventory.update).not.toHaveBeenCalled();
    });

    it('debe lanzar NotFoundException si el producto no existe (flujo anormal)', async () => {
      prisma.inventory.findUnique.mockResolvedValue(null);

      await expect(
        service.adjustStock(99, { quantity: 5, operation: 'increase' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('debe capturar errores inesperados de Prisma y lanzar InternalServerErrorException (Actividad 10)', async () => {
      prisma.inventory.findUnique.mockResolvedValue({
        productId: 1,
        stock: 10,
        product: {},
      });
      prisma.inventory.update.mockRejectedValue(new Error('DB caída'));

      await expect(
        service.adjustStock(1, { quantity: 5, operation: 'increase' }),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('decrementForOrder', () => {
    it('debe descontar el stock cuando hay suficiente inventario', async () => {
      prisma.inventory.findUnique.mockResolvedValue({
        productId: 1,
        stock: 10,
        product: {},
      });
      prisma.inventory.update.mockResolvedValue({ productId: 1, stock: 8 });

      const result = await service.decrementForOrder(1, 2);

      expect(prisma.inventory.update).toHaveBeenCalledWith({
        where: { productId: 1 },
        data: { stock: { decrement: 2 } },
      });
      expect(result.stock).toBe(8);
    });

    it('debe lanzar BadRequestException cuando no hay stock suficiente (flujo anormal)', async () => {
      prisma.inventory.findUnique.mockResolvedValue({
        productId: 1,
        stock: 1,
        product: {},
      });

      await expect(service.decrementForOrder(1, 5)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});