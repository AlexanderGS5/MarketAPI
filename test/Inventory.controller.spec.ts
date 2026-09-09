import { Test, TestingModule } from '@nestjs/testing';
import { InventoryController } from '../src/modules/inventory/inventory.controller';
import { InventoryService } from '../src/modules/inventory/inventory.service';

describe('InventoryController', () => {
  let controller: InventoryController;
  let service: {
    findLowStock: jest.Mock;
    findByProduct: jest.Mock;
    adjustStock: jest.Mock;
  };

  beforeEach(async () => {
    // El controller no debe tener lógica propia: solo debe delegar al service.
    // Por eso aquí probamos que llama al método correcto con los parámetros correctos.
    service = {
      findLowStock: jest.fn(),
      findByProduct: jest.fn(),
      adjustStock: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [InventoryController],
      providers: [{ provide: InventoryService, useValue: service }],
    }).compile();

    controller = module.get<InventoryController>(InventoryController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findLowStock', () => {
    it('debe llamar a inventoryService.findLowStock con el umbral convertido a número', () => {
      controller.findLowStock('10');

      expect(service.findLowStock).toHaveBeenCalledWith(10);
    });

    it('debe llamar a inventoryService.findLowStock con undefined si no se envía umbral', () => {
      controller.findLowStock(undefined);

      expect(service.findLowStock).toHaveBeenCalledWith(undefined);
    });
  });

  describe('findByProduct', () => {
    it('debe llamar a inventoryService.findByProduct con el productId recibido', () => {
      controller.findByProduct(5);

      expect(service.findByProduct).toHaveBeenCalledWith(5);
    });
  });

  describe('adjustStock', () => {
    it('debe llamar a inventoryService.adjustStock con productId y el DTO', () => {
      const dto = { quantity: 3, operation: 'increase' as const };

      controller.adjustStock(5, dto);

      expect(service.adjustStock).toHaveBeenCalledWith(5, dto);
    });
  });
});