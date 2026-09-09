import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @ApiProperty({ required: true, description: 'Contraseña actual del usuario' })
  @IsNotEmpty()
  @IsString()
  currentPassword: string;

  @ApiProperty({ required: true, description: 'Nueva contraseña (mínimo 6 caracteres)', minLength: 6 })
  @IsString()
  @MinLength(6)
  newPassword: string;
}