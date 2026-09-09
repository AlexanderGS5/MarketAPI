import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { CategoriesService } from '../src/modules/categories/categories.service';
import { PrismaService } from '../src/prisma/prisma.service';

describe('CategoriesService', () => {
  let service: CategoriesService;

  const mockPrisma = {
    category: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  describe('create', () => {
    it('debe crear una categoría correctamente', async () => {
      const dto = {
        name: 'Electrónica',
        description: 'Productos electrónicos',
      };

      const result = {
        id: 1,
        ...dto,
      };

      mockPrisma.category.findUnique.mockResolvedValue(null);
      mockPrisma.category.create.mockResolvedValue(result);

      expect(await service.create(dto)).toEqual(result);

      expect(mockPrisma.category.findUnique).toHaveBeenCalledWith({
        where: { name: dto.name },
      });

      expect(mockPrisma.category.create).toHaveBeenCalledWith({
        data: dto,
      });
    });

    it('debe lanzar ConflictException si la categoría ya existe', async () => {
      const dto = {
        name: 'Electrónica',
        description: 'Productos electrónicos',
      };

      mockPrisma.category.findUnique.mockResolvedValue({
        id: 1,
        name: 'Electrónica',
      });

      await expect(service.create(dto)).rejects.toThrow(
        ConflictException,
      );

      expect(mockPrisma.category.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('debe regresar todas las categorías ordenadas por nombre', async () => {
      const categories = [
        {
          id: 1,
          name: 'Accesorios',
          description: null,
        },
        {
          id: 2,
          name: 'Electrónica',
          description: 'Productos electrónicos',
        },
      ];

      mockPrisma.category.findMany.mockResolvedValue(categories);

      const result = await service.findAll();

      expect(result).toEqual(categories);

      expect(mockPrisma.category.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
      });
    });
  });

  describe('findOne', () => {
    it('debe regresar una categoría existente', async () => {
      const category = {
        id: 1,
        name: 'Electrónica',
        description: 'Productos electrónicos',
        products: [],
      };

      mockPrisma.category.findUnique.mockResolvedValue(category);

      const result = await service.findOne(1);

      expect(result).toEqual(category);

      expect(mockPrisma.category.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: { products: true },
      });
    });

    it('debe lanzar NotFoundException si no existe', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(
        NotFoundException,
      );

      expect(mockPrisma.category.findUnique).toHaveBeenCalledWith({
        where: { id: 999 },
        include: { products: true },
      });
    });
  });

  describe('update', () => {
    it('debe actualizar una categoría existente', async () => {
      const dto = {
        name: 'Electrónica actualizada',
        description: 'Nueva descripción',
      };

      const category = {
        id: 1,
        name: 'Electrónica',
        description: 'Productos electrónicos',
        products: [],
      };

      const updatedCategory = {
        id: 1,
        ...dto,
      };

      mockPrisma.category.findUnique.mockResolvedValue(category);
      mockPrisma.category.update.mockResolvedValue(updatedCategory);

      const result = await service.update(1, dto);

      expect(result).toEqual(updatedCategory);

      expect(mockPrisma.category.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: dto,
      });
    });

    it('debe lanzar NotFoundException si la categoría no existe', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(null);

      await expect(
        service.update(999, {
          name: 'Nueva categoría',
        }),
      ).rejects.toThrow(NotFoundException);

      expect(mockPrisma.category.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('debe eliminar una categoría existente', async () => {
      const category = {
        id: 1,
        name: 'Electrónica',
        description: null,
        products: [],
      };

      const deletedCategory = {
        id: 1,
        name: 'Electrónica',
        description: null,
      };

      mockPrisma.category.findUnique.mockResolvedValue(category);
      mockPrisma.category.delete.mockResolvedValue(deletedCategory);

      const result = await service.remove(1);

      expect(result).toEqual(deletedCategory);

      expect(mockPrisma.category.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('debe lanzar NotFoundException si la categoría no existe', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(
        NotFoundException,
      );

      expect(mockPrisma.category.delete).not.toHaveBeenCalled();
    });
  });
});