import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateProductDto } from './create.product.dto';

// El stock inicial no se actualiza aquí; para eso existe el módulo inventory.
export class UpdateProductDto extends PartialType(
  OmitType(CreateProductDto, ['initialStock'] as const),
) {}