import { Body, Controller, Get, Param, ParseIntPipe, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { AdjustStockDto } from './dto/adjust.stock.dto';
import { InventoryEntity } from './inventory.entity';

@ApiBearerAuth()
@ApiTags('Inventario')
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @ApiOperation({ summary: 'Consultar productos con stock bajo un umbral' })
  @ApiQuery({
    name: 'threshold',
    required: false,
    description: 'Umbral de stock bajo (por defecto 5)',
    example: 5,
  })
  @ApiOkResponse({ type: InventoryEntity, isArray: true })
  @Get('low-stock')
  findLowStock(@Query('threshold') threshold?: string) {
    return this.inventoryService.findLowStock(
      threshold ? Number(threshold) : undefined,
    );
  }

  @ApiOperation({ summary: 'Consultar el inventario de un producto por su ID' })
  @ApiParam({ name: 'productId', description: 'ID del producto', example: 1 })
  @ApiOkResponse({ type: InventoryEntity })
  @Get(':productId')
  findByProduct(@Param('productId', ParseIntPipe) productId: number) {
    return this.inventoryService.findByProduct(productId);
  }

  @ApiOperation({ summary: 'Ajustar el stock de un producto (entrada o salida)' })
  @ApiParam({ name: 'productId', description: 'ID del producto', example: 1 })
  @ApiOkResponse({ type: InventoryEntity })
  @Patch(':productId')
  adjustStock(
    @Param('productId', ParseIntPipe) productId: number,
    @Body() dto: AdjustStockDto,
  ) {
    return this.inventoryService.adjustStock(productId, dto);
  }
}