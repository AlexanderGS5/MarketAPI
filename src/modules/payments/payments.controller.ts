import { Body, Controller, Get, Param, ParseIntPipe, Post, Req } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CreatePaymentDto } from './dto/create.payment.dto';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  create(@Req() req, @Body() dto: CreatePaymentDto) {
    return this.paymentsService.create(req.user.userId, dto);
  }

  @Get('order/:orderId')
  findByOrder(@Req() req, @Param('orderId', ParseIntPipe) orderId: number) {
    return this.paymentsService.findByOrder(req.user.userId, orderId);
  }
}