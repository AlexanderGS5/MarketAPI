import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateProductDto } from './product.dto';


export class UpdateProductDto extends PartialType(
  OmitType(CreateProductDto, ['initialStock'] as const),
) {}