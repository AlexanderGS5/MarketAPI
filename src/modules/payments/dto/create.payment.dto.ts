import { IsIn, IsInt, IsPositive } from 'class-validator';

export class CreatePaymentDto {
  @IsInt()
  @IsPositive()
  orderId: number;

  @IsIn(['card', 'cash', 'transfer'])
  method: 'card' | 'cash' | 'transfer';
}