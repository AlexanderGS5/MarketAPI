import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, IsPositive } from 'class-validator';

export class AdjustStockDto {
  @ApiProperty({
    required: true,
    description: 'Cantidad a ajustar en el stock (siempre positiva)',
    example: 5,
  })
  @IsInt()
  @IsPositive()
  quantity: number;

  @ApiProperty({
    required: true,
    description:
      "Tipo de movimiento: 'increase' para entradas de mercancía, 'decrease' para salidas manuales",
    enum: ['increase', 'decrease'],
    example: 'increase',
  })
  @IsIn(['increase', 'decrease'])
  operation: 'increase' | 'decrease';
}