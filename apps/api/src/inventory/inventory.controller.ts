import { Controller, Get, Post, Body, Param, UseGuards, Request } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleEnum } from '@prisma/client';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TenantRequest } from '../middleware/tenant.middleware';

class CreateWarehouseDto {
  name: string;
  location?: string;
}

class CreateProductDto {
  sku: string;
  name: string;
  description?: string;
  price: number;
  quantity?: number;
  reorderPoint?: number;
  warehouseId?: string;
}

class CreateVendorDto {
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
}

class CreateCustomerDto {
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
}

class CreatePODto {
  poNumber: string;
  vendorId: string;
  lines: { productId: string; quantity: number; unitPrice: number }[];
}

class ReceiveGoodsDto {
  grNumber: string;
  purchaseOrderId: string;
  receivedDate?: Date;
}

@ApiTags('Inventory & Supply Chain')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('warehouses')
  @ApiOperation({ summary: 'List all storage warehouses' })
  async getWarehouses(@Request() req: TenantRequest) {
    return this.inventoryService.getWarehouses(req.tenantId!);
  }

  @Post('warehouses')
  @Roles(RoleEnum.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Register a new warehouse facility' })
  async createWarehouse(@Request() req: TenantRequest, @Body() dto: CreateWarehouseDto) {
    return this.inventoryService.createWarehouse(req.tenantId!, dto);
  }

  @Get('products')
  @ApiOperation({ summary: 'List products/SKUs catalog' })
  async getProducts(@Request() req: TenantRequest) {
    return this.inventoryService.getProducts(req.tenantId!);
  }

  @Get('products/reorder-alerts')
  @ApiOperation({ summary: 'Retrieve products matching low stock threshold levels' })
  async getReorderAlerts(@Request() req: TenantRequest) {
    return this.inventoryService.getReorderAlerts(req.tenantId!);
  }

  @Post('products')
  @Roles(RoleEnum.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Add a new product to inventory catalog' })
  async createProduct(@Request() req: TenantRequest, @Body() dto: CreateProductDto) {
    return this.inventoryService.createProduct(req.tenantId!, dto);
  }

  @Get('vendors')
  @ApiOperation({ summary: 'Retrieve vendor contact sheets' })
  async getVendors(@Request() req: TenantRequest) {
    return this.inventoryService.getVendors(req.tenantId!);
  }

  @Post('vendors')
  @Roles(RoleEnum.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Create new supplier profile' })
  async createVendor(@Request() req: TenantRequest, @Body() dto: CreateVendorDto) {
    return this.inventoryService.createVendor(req.tenantId!, dto);
  }

  @Get('customers')
  @ApiOperation({ summary: 'Retrieve customer directory' })
  async getCustomers(@Request() req: TenantRequest) {
    return this.inventoryService.getCustomers(req.tenantId!);
  }

  @Post('customers')
  @Roles(RoleEnum.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Register customer profile' })
  async createCustomer(@Request() req: TenantRequest, @Body() dto: CreateCustomerDto) {
    return this.inventoryService.createCustomer(req.tenantId!, dto);
  }

  @Get('purchase-orders')
  @ApiOperation({ summary: 'List purchase orders' })
  async getPurchaseOrders(@Request() req: TenantRequest) {
    return this.inventoryService.getPurchaseOrders(req.tenantId!);
  }

  @Post('purchase-orders')
  @Roles(RoleEnum.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Create a new vendor procurement Purchase Order' })
  async createPurchaseOrder(@Request() req: TenantRequest, @Body() dto: CreatePODto) {
    return this.inventoryService.createPurchaseOrder(req.tenantId!, dto);
  }

  @Post('goods-receipts')
  @Roles(RoleEnum.INVENTORY_MANAGER)
  @ApiOperation({ summary: 'Record a Goods Receipt and automatically update product quantities' })
  async receiveGoods(@Request() req: TenantRequest, @Body() dto: ReceiveGoodsDto) {
    return this.inventoryService.receiveGoods(req.tenantId!, dto);
  }
}
