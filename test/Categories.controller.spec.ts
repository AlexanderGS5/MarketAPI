import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesController } from '../src/modules/categories/categories.controller';
import { CategoriesService } from '../src/modules/categories/categories.service';

describe('CategoriesController', () => {
  let controller: CategoriesController;

  const mockCategoriesService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [
        {
          provide: CategoriesService,
          useValue: mockCategoriesService,
        },
      ],
    }).compile();

    controller = module.get<CategoriesController>(
      CategoriesController,
    );
  });

  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  it('create() debe llamar al servicio', async () => {
    const dto = {
      name: 'Electrónica',
      description: 'Productos electrónicos',
    };

    const result = {
      id: 1,
      ...dto,
    };

    mockCategoriesService.create.mockResolvedValue(result);

    expect(await controller.create(dto)).toEqual(result);

    expect(mockCategoriesService.create).toHaveBeenCalledWith(dto);
  });

  it('findAll() debe llamar al servicio', async () => {
    const result = [
      {
        id: 1,
        name: 'Electrónica',
        description: null,
      },
    ];

    mockCategoriesService.findAll.mockResolvedValue(result);

    expect(await controller.findAll()).toEqual(result);

    expect(mockCategoriesService.findAll).toHaveBeenCalled();
  });

  it('findOne() debe llamar al servicio', async () => {
    const result = {
      id: 1,
      name: 'Electrónica',
      description: null,
      products: [],
    };

    mockCategoriesService.findOne.mockResolvedValue(result);

    expect(await controller.findOne(1)).toEqual(result);

    expect(mockCategoriesService.findOne).toHaveBeenCalledWith(1);
  });

  it('update() debe llamar al servicio', async () => {
    const dto = {
      name: 'Electrónica actualizada',
    };

    const result = {
      id: 1,
      name: 'Electrónica actualizada',
      description: null,
    };

    mockCategoriesService.update.mockResolvedValue(result);

    expect(await controller.update(1, dto)).toEqual(result);

    expect(mockCategoriesService.update).toHaveBeenCalledWith(
      1,
      dto,
    );
  });

  it('remove() debe llamar al servicio', async () => {
    const result = {
      id: 1,
      name: 'Electrónica',
      description: null,
    };

    mockCategoriesService.remove.mockResolvedValue(result);

    expect(await controller.remove(1)).toEqual(result);

    expect(mockCategoriesService.remove).toHaveBeenCalledWith(1);
  });
});