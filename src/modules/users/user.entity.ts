import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserEntity {
  @ApiProperty({ description: 'Identificador del usuario' })
  id: number;

  @ApiProperty({ description: 'Nombre completo del usuario' })
  name: string;

  @ApiProperty({ description: 'Correo electrónico del usuario' })
  email: string;

  @ApiProperty({ description: 'Nombre de usuario (username) para login' })
  username: string;

  @ApiProperty({ description: "Rol del usuario ('user' o 'admin')", example: 'user' })
  role: string;

  @ApiProperty({ description: 'Indica si la cuenta está activa (false = baja lógica)' })
  active: boolean;

  @ApiPropertyOptional({ description: 'URL de la imagen de perfil', nullable: true })
  image: string | null;

  @ApiProperty({ description: 'Fecha de creación del usuario' })
  createdAt: Date;
}