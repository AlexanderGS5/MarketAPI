import { BadRequestException, ForbiddenException, Injectable, InternalServerErrorException, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePaymentDto } from './dto/create.payment.dto';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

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

    try {
      return await this.prisma.$transaction(async (tx) => {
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
    } catch (error) {
      this.logger.error(`Error registrando el pago de la orden ${dto.orderId}`, error);
      throw new InternalServerErrorException(
        'No se pudo registrar el pago, intenta de nuevo',
      );
    }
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