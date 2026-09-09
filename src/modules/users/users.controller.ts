import { Body, Controller, Get, Param, ParseIntPipe, Patch, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update.profile.dto';
import { ChangePasswordDto } from './dto/change.password.dto';
import { UserEntity } from './user.entity';

@ApiBearerAuth()
@ApiTags('Usuarios')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @ApiOperation({ summary: 'Consultar el perfil del usuario autenticado' })
  @ApiOkResponse({ type: UserEntity })
  @Get('me')
  getProfile(@Req() req) {
    return this.usersService.getProfile(req.user.userId);
  }

  @ApiOperation({ summary: 'Actualizar el perfil del usuario autenticado' })
  @ApiOkResponse({ type: UserEntity })
  @Patch('me')
  updateProfile(@Req() req, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(req.user.userId, dto);
  }

  @ApiOperation({ summary: 'Cambiar la contraseña del usuario autenticado' })
  @ApiOkResponse({ description: 'Contraseña actualizada correctamente' })
  @Patch('me/password')
  changePassword(@Req() req, @Body() dto: ChangePasswordDto) {
    return this.usersService.changePassword(req.user.userId, dto);
  }

  @ApiOperation({ summary: 'Listar todos los usuarios (solo administradores)' })
  @ApiOkResponse({ type: UserEntity, isArray: true })
  @Get()
  findAll(@Req() req) {
    return this.usersService.findAll(req.user.userId);
  }

  @ApiOperation({ summary: 'Dar de baja lógica a un usuario (solo administradores)' })
  @ApiParam({ name: 'id', description: 'ID del usuario a desactivar', example: 3 })
  @ApiOkResponse({ type: UserEntity })
  @Patch(':id/deactivate')
  deactivate(@Req() req, @Param('id', ParseIntPipe) id: number) {
    return this.usersService.deactivate(req.user.userId, id);
  }
}