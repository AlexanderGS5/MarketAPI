import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './dto/create.product.dto';
import { UpdateProductDto } from './dto/update.product.dto';
import { FilterProductDto } from './dto/filter.product.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateProductDto) {
    const { initialStock, ...productData } = dto;

    return this.prisma.product.create({
      data: {
        ...productData,
        inventory: {
          create: { stock: initialStock ?? 0 },
        },
      },
      include: { category: true, inventory: true },
    });
  }

  findAll(filter: FilterProductDto) {
    return this.prisma.product.findMany({
      where: {
        active: true,
        categoryId: filter.categoryId,
        name: filter.search
          ? { contains: filter.search }
          : undefined,
      },
      include: { category: true, inventory: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: number) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { category: true, inventory: true },
    });
    if (!product) {
      throw new NotFoundException(`Producto ${id} no encontrado`);
    }
    return product;
  }

  async update(id: number, dto: UpdateProductDto) {
    await this.findOne(id);
    return this.prisma.product.update({
      where: { id },
      data: dto,
      include: { category: true, inventory: true },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    // Baja lógica: no se elimina físicamente para no romper OrderItems históricos.
    return this.prisma.product.update({
      where: { id },
      data: { active: false },
    });
  }
}