import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, IsUrl } from 'class-validator';

export class UpdateProfileDto {
  @ApiPropertyOptional({ description: 'Nombre completo del usuario', example: 'Ana Torres' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Correo electrónico del usuario', example: 'ana@correo.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ description: 'URL de la imagen de perfil', example: 'https://ejemplo.com/foto.jpg' })
  @IsOptional()
  @IsUrl()
  image?: string;
}