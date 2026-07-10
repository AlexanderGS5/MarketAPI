import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateReviewDto } from './dto/create.review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateReviewDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });
    if (!product || !product.active) {
      throw new NotFoundException(`Producto ${dto.productId} no encontrado`);
    }

    const existing = await this.prisma.review.findFirst({
      where: { productId: dto.productId, userId },
    });
    if (existing) {
      throw new ConflictException('Ya calificaste este producto');
    }

    return this.prisma.review.create({
      data: {
        rating: dto.rating,
        comment: dto.comment,
        productId: dto.productId,
        userId,
      },
    });
  }

  async findByProduct(productId: number) {
    const reviews = await this.prisma.review.findMany({
      where: { productId },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const average =
      reviews.length > 0
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        : 0;

    return {
      productId,
      totalReviews: reviews.length,
      averageRating: Math.round(average * 10) / 10,
      reviews,
    };
  }

  async remove(userId: number, id: number) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException(`Reseña ${id} no encontrada`);
    }
    if (review.userId !== userId) {
      throw new ForbiddenException('No puedes eliminar la reseña de otro usuario');
    }
    return this.prisma.review.delete({ where: { id } });
  }
}