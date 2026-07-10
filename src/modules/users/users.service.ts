import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update.profile.dto';
import { ChangePasswordDto } from './dto/change.password.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}
  private readonly profileSelect = {
    id: true,
    name: true,
    email: true,
    username: true,
    role: true,
    active: true,
    image: true,
    createdAt: true,
  };

  async getProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: this.profileSelect,
    });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return user;
  }

  async updateProfile(userId: number, dto: UpdateProfileDto) {
    await this.getProfile(userId);
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: this.profileSelect,
    });
  }

  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const matches = await bcrypt.compare(dto.currentPassword, user.password);
    if (!matches) {
      throw new BadRequestException('La contraseña actual no es correcta');
    }

    const hashed = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashed },
    });
    return { message: 'Contraseña actualizada correctamente' };
  }

  async findAll(requesterId: number) {
    await this.assertAdmin(requesterId);
    return this.prisma.user.findMany({ select: this.profileSelect });
  }

  async deactivate(requesterId: number, id: number) {
    await this.assertAdmin(requesterId);
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException(`Usuario ${id} no encontrado`);
    }
    return this.prisma.user.update({
      where: { id },
      data: { active: false },
      select: this.profileSelect,
    });
  }

  private async assertAdmin(requesterId: number) {
    const requester = await this.prisma.user.findUnique({
      where: { id: requesterId },
    });
    if (!requester || requester.role !== 'admin') {
      throw new ForbiddenException('Solo un administrador puede realizar esta acción');
    }
  }
}