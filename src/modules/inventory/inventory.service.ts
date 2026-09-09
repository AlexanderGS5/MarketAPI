import { BadRequestException, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AdjustStockDto } from './dto/adjust.stock.dto';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Obtiene el registro de inventario de un producto, incluyendo los datos del producto.
   * @param productId ID del producto a consultar.
   * @throws NotFoundException si no existe inventario para ese producto.
   */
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

  /**
   * Genera un reporte de productos cuyo stock está en o por debajo de un umbral,
   * ordenados de menor a mayor stock.
   * @param threshold Umbral de stock bajo. Por defecto 5.
   */
  findLowStock(threshold = 5) {
    return this.prisma.inventory.findMany({
      where: { stock: { lte: threshold } },
      include: { product: true },
      orderBy: { stock: 'asc' },
    });
  }

  /**
   * Ajusta el stock de un producto, sumando (entrada) o restando (salida) la cantidad indicada.
   * @param productId ID del producto.
   * @param dto Cantidad y tipo de operación ('increase' | 'decrease').
   * @throws BadRequestException si una salida deja el stock en negativo.
   * @throws NotFoundException si el producto no tiene inventario registrado.
   * @throws InternalServerErrorException si ocurre un error inesperado al actualizar (ver Actividad 10).
   */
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

  /**
   * Descuenta stock de un producto como parte del procesamiento de una orden.
   * @param productId ID del producto.
   * @param quantity Cantidad a descontar.
   * @throws BadRequestException si no hay stock suficiente para cubrir la orden.
   */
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