import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create.payment.dto';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreatePaymentDto) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
      include: { payment: true },
    });

    if (!order) {
      throw new NotFoundException(`Orden ${dto.orderId} no encontrada`);
    }
    if (order.userId !== userId) {
      throw new ForbiddenException('Esta orden no pertenece al usuario');
    }
    if (order.payment) {
      throw new BadRequestException('Esta orden ya tiene un pago registrado');
    }

    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          method: dto.method,
          amount: order.total,
          status: 'completed',
        },
      });

      await tx.order.update({
        where: { id: order.id },
        data: { status: 'paid' },
      });

      return payment;
    });
  }

  async findByOrder(userId: number, orderId: number) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException(`Orden ${orderId} no encontrada`);
    }
    if (order.userId !== userId) {
      throw new ForbiddenException('Esta orden no pertenece al usuario');
    }

    const payment = await this.prisma.payment.findUnique({ where: { orderId } });
    if (!payment) {
      throw new NotFoundException('Esta orden todavía no tiene un pago registrado');
    }
    return payment;
  }
}