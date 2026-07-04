import { IsIn, IsInt, IsPositive } from 'class-validator';

export class AdjustStockDto {
  @IsInt()
  @IsPositive()
  quantity: number;

  // 'increase' para entradas de mercancía, 'decrease' para salidas manuales
  @IsIn(['increase', 'decrease'])
  operation: 'increase' | 'decrease';
}