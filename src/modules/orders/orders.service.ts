import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateOrderDto } from './dto/create.order.dto';
import { UpdateOrderStatusDto } from './dto/update.order.status.dto';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      let total = 0;
      const itemsData: {
        productId: number;
        quantity: number;
        unitPrice: number;
      }[] = [];

      for (const item of dto.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          include: { inventory: true },
        });

        if (!product || !product.active) {
          throw new NotFoundException(
            `Producto ${item.productId} no encontrado`,
          );
        }
        if (!product.inventory || product.inventory.stock < item.quantity) {
          throw new BadRequestException(
            `Stock insuficiente para "${product.name}"`,
          );
        }

        const unitPrice = Number(product.price);
        total += unitPrice * item.quantity;

        itemsData.push({
          productId: product.id,
          quantity: item.quantity,
          unitPrice,
        });

        await tx.inventory.update({
          where: { productId: product.id },
          data: { stock: { decrement: item.quantity } },
        });
      }

      return tx.order.create({
        data: {
          user: { connect: { id: userId } },
          total,
          status: 'pending',
          items: { create: itemsData },
        },
        include: { items: { include: { product: true } } },
      });
    });
  }

  findAllByUser(userId: number) {
    return this.prisma.order.findMany({
      where: { userId },
      include: { items: { include: { product: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: number, id: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: { include: { product: true } } },
    });
    if (!order) {
      throw new NotFoundException(`Orden ${id} no encontrada`);
    }
    if (order.userId !== userId) {
      throw new ForbiddenException('Esta orden no pertenece al usuario');
    }
    return order;
  }

  async updateStatus(id: number, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) {
      throw new NotFoundException(`Orden ${id} no encontrada`);
    }
    return this.prisma.order.update({
      where: { id },
      data: { status: dto.status },
    });
  }
}