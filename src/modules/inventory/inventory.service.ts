import { BadRequestException, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AdjustStockDto } from './dto/adjust.stock.dto';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findByProduct(productId: number) {
    const inventory = await this.prisma.inventory.findUnique({
      where: { productId },
      include: { product: true },
    });
    if (!inventory) {
      throw new NotFoundException(
        `No existe inventario para el producto ${productId}`,
      );
    }
    return inventory;
  }

  findLowStock(threshold = 5) {
    return this.prisma.inventory.findMany({
      where: { stock: { lte: threshold } },
      include: { product: true },
      orderBy: { stock: 'asc' },
    });
  }

  async adjustStock(productId: number, dto: AdjustStockDto) {
    const inventory = await this.findByProduct(productId);

    const newStock =
      dto.operation === 'increase'
        ? inventory.stock + dto.quantity
        : inventory.stock - dto.quantity;

    if (newStock < 0) {
      throw new BadRequestException(
        'No hay suficiente stock para realizar esta salida',
      );
    }

    try {
      return await this.prisma.inventory.update({
        where: { productId },
        data: { stock: newStock },
      });
    } catch (error) {
      this.logger.error(`Error al ajustar stock del producto ${productId}`, error);
      throw new InternalServerErrorException(
        'No se pudo actualizar el inventario, intenta de nuevo',
      );
    }
  }

  async decrementForOrder(productId: number, quantity: number) {
    const inventory = await this.findByProduct(productId);
    if (inventory.stock < quantity) {
      throw new BadRequestException(
        `Stock insuficiente para el producto ${productId}`,
      );
    }
    return this.prisma.inventory.update({
      where: { productId },
      data: { stock: { decrement: quantity } },
    });
  }
}