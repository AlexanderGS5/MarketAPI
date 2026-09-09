import { ApiProperty } from '@nestjs/swagger';

export class ProductEntity {
  @ApiProperty({ description: 'Identificador del producto' })
  id: number;

  @ApiProperty({ description: 'Nombre del producto' })
  name: string;

  @ApiProperty({ description: 'Precio del producto' })
  price: number;
}