import { Controller, Get, Param, Query, UseGuards, Request } from '@nestjs/common';
import { ForecastingService } from './forecasting.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TenantRequest } from '../middleware/tenant.middleware';

@ApiTags('AI & ML Forecasting')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('forecasting')
export class ForecastingController {
  constructor(private readonly forecastingService: ForecastingService) {}

  @Get('revenue')
  @ApiOperation({ summary: 'Generate 30-day corporate revenue forecasting graph' })
  async getRevenueForecast(@Request() req: TenantRequest, @Query('periods') periods?: number) {
    return this.forecastingService.getRevenueForecast(req.tenantId!, periods ? Number(periods) : 30);
  }

  @Get('stock/:productId')
  @ApiOperation({ summary: 'Generate 30-day product stock depletion/demand forecast' })
  async getStockForecast(
    @Request() req: TenantRequest,
    @Param('productId') productId: string,
    @Query('periods') periods?: number,
  ) {
    return this.forecastingService.getStockForecast(req.tenantId!, productId, periods ? Number(periods) : 30);
  }
}
