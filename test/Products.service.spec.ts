import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';

import { ProductsService } from '../src/modules/products/products.service';
import { PrismaService } from '../src/prisma/prisma.service';

describe('ProductsService', () => {
  let service: ProductsService;

  let prisma: {
    product: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      product: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('debe crear un producto con el stock inicial indicado', async () => {
      const dto = {
        name: 'Mouse',
        description: 'Mouse inalámbrico',
        price: 250,
        categoryId: 1,
        initialStock: 10,
      };

      const product = {
        id: 1,
        name: 'Mouse',
        description: 'Mouse inalámbrico',
        price: 250,
        categoryId: 1,
        active: true,
        category: {
          id: 1,
          name: 'Tecnología',
        },
        inventory: {
          productId: 1,
          stock: 10,
        },
      };

      prisma.product.create.mockResolvedValue(product);

      const result = await service.create(dto);

      expect(prisma.product.create).toHaveBeenCalledWith({
        data: {
          name: 'Mouse',
          description: 'Mouse inalámbrico',
          price: 250,
          categoryId: 1,
          inventory: {
            create: {
              stock: 10,
            },
          },
        },
        include: {
          category: true,
          inventory: true,
        },
      });

      expect(result).toEqual(product);
    });

    it('debe crear el producto con stock 0 cuando no se proporciona initialStock', async () => {
      const dto = {
        name: 'Teclado',
        price: 500,
        categoryId: 1,
      };

      const product = {
        id: 2,
        name: 'Teclado',
        price: 500,
        categoryId: 1,
        category: {},
        inventory: {
          stock: 0,
        },
      };

      prisma.product.create.mockResolvedValue(product);

      const result = await service.create(dto);

      expect(prisma.product.create).toHaveBeenCalledWith({
        data: {
          name: 'Teclado',
          price: 500,
          categoryId: 1,
          inventory: {
            create: {
              stock: 0,
            },
          },
        },
        include: {
          category: true,
          inventory: true,
        },
      });

      expect(result).toEqual(product);
    });
  });

  describe('findAll', () => {
    it('debe regresar todos los productos activos', async () => {
      const products = [
        {
          id: 1,
          name: 'Mouse',
          price: 250,
          active: true,
        },
        {
          id: 2,
          name: 'Teclado',
          price: 500,
          active: true,
        },
      ];

      prisma.product.findMany.mockResolvedValue(products);

      const result = await service.findAll({});

      expect(prisma.product.findMany).toHaveBeenCalledWith({
        where: {
          active: true,
          categoryId: undefined,
          name: undefined,
        },
        include: {
          category: true,
          inventory: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      expect(result).toEqual(products);
    });

    it('debe filtrar productos por categoryId', async () => {
      prisma.product.findMany.mockResolvedValue([]);

      await service.findAll({
        categoryId: 2,
      });

      expect(prisma.product.findMany).toHaveBeenCalledWith({
        where: {
          active: true,
          categoryId: 2,
          name: undefined,
        },
        include: {
          category: true,
          inventory: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });

    it('debe buscar productos por nombre', async () => {
      prisma.product.findMany.mockResolvedValue([]);

      await service.findAll({
        search: 'Mouse',
      });

      expect(prisma.product.findMany).toHaveBeenCalledWith({
        where: {
          active: true,
          categoryId: undefined,
          name: {
            contains: 'Mouse',
          },
        },
        include: {
          category: true,
          inventory: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });

    it('debe filtrar por categoría y búsqueda al mismo tiempo', async () => {
      prisma.product.findMany.mockResolvedValue([]);

      await service.findAll({
        categoryId: 1,
        search: 'Mouse',
      });

      expect(prisma.product.findMany).toHaveBeenCalledWith({
        where: {
          active: true,
          categoryId: 1,
          name: {
            contains: 'Mouse',
          },
        },
        include: {
          category: true,
          inventory: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    });
  });

  describe('findOne', () => {
    it('debe regresar el producto cuando existe', async () => {
      const product = {
        id: 1,
        name: 'Mouse',
        price: 250,
        category: {},
        inventory: {},
      };

      prisma.product.findUnique.mockResolvedValue(product);

      const result = await service.findOne(1);

      expect(prisma.product.findUnique).toHaveBeenCalledWith({
        where: {
          id: 1,
        },
        include: {
          category: true,
          inventory: true,
        },
      });

      expect(result).toEqual(product);
    });

    it('debe lanzar NotFoundException cuando el producto no existe', async () => {
      prisma.product.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(
        NotFoundException,
      );

      expect(prisma.product.findUnique).toHaveBeenCalledWith({
        where: {
          id: 999,
        },
        include: {
          category: true,
          inventory: true,
        },
      });
    });
  });

  describe('update', () => {
    it('debe actualizar el producto cuando existe', async () => {
      const existingProduct = {
        id: 1,
        name: 'Mouse',
        price: 250,
        category: {},
        inventory: {},
      };

      const updatedProduct = {
        ...existingProduct,
        name: 'Mouse Gamer',
        price: 350,
      };

      prisma.product.findUnique.mockResolvedValue(existingProduct);
      prisma.product.update.mockResolvedValue(updatedProduct);

      const result = await service.update(1, {
        name: 'Mouse Gamer',
        price: 350,
      });

      expect(prisma.product.findUnique).toHaveBeenCalledWith({
        where: {
          id: 1,
        },
        include: {
          category: true,
          inventory: true,
        },
      });

      expect(prisma.product.update).toHaveBeenCalledWith({
        where: {
          id: 1,
        },
        data: {
          name: 'Mouse Gamer',
          price: 350,
        },
        include: {
          category: true,
          inventory: true,
        },
      });

      expect(result).toEqual(updatedProduct);
    });

    it('debe lanzar NotFoundException si se intenta actualizar un producto inexistente', async () => {
      prisma.product.findUnique.mockResolvedValue(null);

      await expect(
        service.update(999, {
          name: 'Producto inexistente',
        }),
      ).rejects.toThrow(NotFoundException);

      expect(prisma.product.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('debe realizar la baja lógica del producto', async () => {
      const existingProduct = {
        id: 1,
        name: 'Mouse',
        active: true,
        category: {},
        inventory: {},
      };

      const removedProduct = {
        id: 1,
        name: 'Mouse',
        active: false,
      };

      prisma.product.findUnique.mockResolvedValue(existingProduct);
      prisma.product.update.mockResolvedValue(removedProduct);

      const result = await service.remove(1);

      expect(prisma.product.update).toHaveBeenCalledWith({
        where: {
          id: 1,
        },
        data: {
          active: false,
        },
      });

      expect(result).toEqual(removedProduct);
    });

    it('debe lanzar NotFoundException al eliminar un producto inexistente', async () => {
      prisma.product.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(
        NotFoundException,
      );

      expect(prisma.product.update).not.toHaveBeenCalled();
    });
  });
});

