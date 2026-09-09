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

  /**
   * Obtiene el perfil público de un usuario (nunca incluye el password).
   * @param userId ID del usuario.
   * @throws NotFoundException si el usuario no existe.
   */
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

  /**
   * Actualiza los datos de perfil (nombre, email, imagen) del usuario.
   * @param userId ID del usuario autenticado.
   * @param dto Campos a actualizar (todos opcionales).
   * @throws NotFoundException si el usuario no existe.
   */
  async updateProfile(userId: number, dto: UpdateProfileDto) {
    await this.getProfile(userId);
    return this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: this.profileSelect,
    });
  }

  /**
   * Cambia la contraseña del usuario, validando primero la contraseña actual.
   * @param userId ID del usuario autenticado.
   * @param dto Contraseña actual y nueva contraseña.
   * @throws NotFoundException si el usuario no existe.
   * @throws BadRequestException si la contraseña actual no coincide.
   */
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

  /**
   * Lista todos los usuarios del sistema. Solo administradores.
   * @param requesterId ID del usuario que hace la petición (debe ser admin).
   * @throws ForbiddenException si quien solicita no es administrador.
   */
  async findAll(requesterId: number) {
    await this.assertAdmin(requesterId);
    return this.prisma.user.findMany({ select: this.profileSelect });
  }

  /**
   * Da de baja lógica (desactiva) a un usuario. Solo administradores.
   * @param requesterId ID del usuario que hace la petición (debe ser admin).
   * @param id ID del usuario a desactivar.
   * @throws ForbiddenException si quien solicita no es administrador.
   * @throws NotFoundException si el usuario a desactivar no existe.
   */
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

  /**
   * Verifica que el usuario que hace la petición tenga rol de administrador.
   * @param requesterId ID del usuario a verificar.
   * @throws ForbiddenException si no es administrador.
   */
  private async assertAdmin(requesterId: number) {
    const requester = await this.prisma.user.findUnique({
      where: { id: requesterId },
    });
    if (!requester || requester.role !== 'admin') {
      throw new ForbiddenException('Solo un administrador puede realizar esta acción');
    }
  }
}