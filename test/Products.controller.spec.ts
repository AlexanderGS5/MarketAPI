import { Test, TestingModule } from '@nestjs/testing';
import { ProductsController } from '../src/modules/products/products.controller';
import { ProductsService } from '../src/modules/products/products.service';

describe('ProductsController', () => {
  let controller: ProductsController;

  let service: {
    create: jest.Mock;
    findAll: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };

  beforeEach(async () => {
    service = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        {
          provide: ProductsService,
          useValue: service,
        },
      ],
    }).compile();

    controller = module.get<ProductsController>(ProductsController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('debe llamar a productsService.create con el DTO', () => {
      const dto = {
        name: 'Mouse',
        price: 250,
        categoryId: 1,
        initialStock: 10,
      };

      service.create.mockReturnValue({ id: 1, ...dto });

      const result = controller.create(dto);

      expect(service.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual({ id: 1, ...dto });
    });
  });

  describe('findAll', () => {
    it('debe llamar a productsService.findAll con los filtros', () => {
      const filter = {
        categoryId: 1,
        search: 'Mouse',
      };

      service.findAll.mockReturnValue([]);

      controller.findAll(filter);

      expect(service.findAll).toHaveBeenCalledWith(filter);
    });
  });

  describe('findOne', () => {
    it('debe llamar a productsService.findOne con el id', () => {
      service.findOne.mockReturnValue({
        id: 1,
        name: 'Mouse',
      });

      controller.findOne(1);

      expect(service.findOne).toHaveBeenCalledWith(1);
    });
  });

  describe('update', () => {
    it('debe llamar a productsService.update con id y DTO', () => {
      const dto = {
        name: 'Mouse Gamer',
        price: 350,
      };

      service.update.mockReturnValue({
        id: 1,
        ...dto,
      });

      controller.update(1, dto);

      expect(service.update).toHaveBeenCalledWith(1, dto);
    });
  });

  describe('remove', () => {
    it('debe llamar a productsService.remove con el id', () => {
      service.remove.mockReturnValue({
        id: 1,
        active: false,
      });

      controller.remove(1);

      expect(service.remove).toHaveBeenCalledWith(1);
    });
  });
});

