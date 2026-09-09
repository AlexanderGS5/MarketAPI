import { ApiProperty } from '@nestjs/swagger';
import { ProductEntity } from '../products/product.entity';

export class InventoryEntity {
  @ApiProperty({ description: 'Identificador del producto asociado a este inventario' })
  productId: number;

  @ApiProperty({ description: 'Cantidad actual en stock' })
  stock: number;

  @ApiProperty({
    description: 'Datos del producto asociado',
    type: ProductEntity,
  })
  product: ProductEntity;
}