import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { POStatus } from '@prisma/client';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  // --- WAREHOUSES ---
  async getWarehouses(tenantId: string) {
    return this.prisma.warehouse.findMany({
      where: { tenantId },
      include: { products: true },
    });
  }

  async createWarehouse(tenantId: string, dto: { name: string; location?: string }) {
    const existing = await this.prisma.warehouse.findFirst({
      where: { tenantId, name: dto.name },
    });
    if (existing) throw new BadRequestException(`Warehouse ${dto.name} already exists`);

    return this.prisma.warehouse.create({
      data: {
        ...dto,
        tenantId,
      },
    });
  }

  // --- PRODUCTS / SKUS ---
  async getProducts(tenantId: string) {
    return this.prisma.product.findMany({
      where: { tenantId },
      include: { warehouse: true },
      orderBy: { sku: 'asc' },
    });
  }

  async getReorderAlerts(tenantId: string) {
    // Fetch products where quantity is at or below the reorder point
    const products = await this.prisma.product.findMany({
      where: { tenantId },
    });
    return products.filter((p) => p.quantity <= p.reorderPoint);
  }

  async createProduct(
    tenantId: string,
    dto: {
      sku: string;
      name: string;
      description?: string;
      price: number;
      quantity?: number;
      reorderPoint?: number;
      warehouseId?: string;
    },
  ) {
    const existing = await this.prisma.product.findFirst({
      where: { tenantId, sku: dto.sku },
    });
    if (existing) throw new BadRequestException(`Product SKU ${dto.sku} already exists`);

    return this.prisma.product.create({
      data: {
        ...dto,
        tenantId,
        quantity: dto.quantity || 0,
        reorderPoint: dto.reorderPoint || 10,
      },
    });
  }

  // --- VENDORS & CUSTOMERS ---
  async getVendors(tenantId: string) {
    return this.prisma.vendor.findMany({
      where: { tenantId },
    });
  }

  async createVendor(tenantId: string, dto: { name: string; contactName?: string; email?: string; phone?: string }) {
    const existing = await this.prisma.vendor.findFirst({
      where: { tenantId, name: dto.name },
    });
    if (existing) throw new BadRequestException(`Vendor ${dto.name} already exists`);

    return this.prisma.vendor.create({
      data: { ...dto, tenantId },
    });
  }

  async getCustomers(tenantId: string) {
    return this.prisma.customer.findMany({
      where: { tenantId },
    });
  }

  async createCustomer(tenantId: string, dto: { name: string; contactName?: string; email?: string; phone?: string }) {
    const existing = await this.prisma.customer.findFirst({
      where: { tenantId, name: dto.name },
    });
    if (existing) throw new BadRequestException(`Customer ${dto.name} already exists`);

    return this.prisma.customer.create({
      data: { ...dto, tenantId },
    });
  }

  // --- PURCHASE ORDERS (PO) ---
  async getPurchaseOrders(tenantId: string) {
    return this.prisma.purchaseOrder.findMany({
      where: { tenantId },
      include: { vendor: true, lines: { include: { product: true } } },
      orderBy: { date: 'desc' },
    });
  }

  async createPurchaseOrder(
    tenantId: string,
    dto: {
      poNumber: string;
      vendorId: string;
      lines: { productId: string; quantity: number; unitPrice: number }[];
    },
  ) {
    const existing = await this.prisma.purchaseOrder.findFirst({
      where: { tenantId, poNumber: dto.poNumber },
    });
    if (existing) throw new BadRequestException(`PO Number ${dto.poNumber} already exists`);

    const linesData = dto.lines.map((l) => ({
      productId: l.productId,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
      amount: l.quantity * l.unitPrice,
    }));

    return this.prisma.purchaseOrder.create({
      data: {
        poNumber: dto.poNumber,
        vendorId: dto.vendorId,
        status: POStatus.ORDERED,
        tenantId,
        lines: {
          create: linesData,
        },
      },
    });
  }

  // --- GOODS RECEIPTS (GR) & STOCK INCREMENTS ---
  async receiveGoods(
    tenantId: string,
    dto: {
      grNumber: string;
      purchaseOrderId: string;
      receivedDate?: Date;
    },
  ) {
    const po = await this.prisma.purchaseOrder.findUnique({
      where: { id: dto.purchaseOrderId },
      include: { lines: true },
    });
    if (!po || po.tenantId !== tenantId) {
      throw new NotFoundException('Purchase Order not found');
    }
    if (po.status === POStatus.RECEIVED) {
      throw new BadRequestException('Goods already received for this Purchase Order');
    }

    return this.prisma.$transaction(async (tx) => {
      // 1. Create Goods Receipt
      const gr = await tx.goodsReceipt.create({
        data: {
          grNumber: dto.grNumber,
          purchaseOrderId: dto.purchaseOrderId,
          receivedDate: dto.receivedDate || new Date(),
          tenantId,
        },
      });

      // 2. Increment stock levels for each item in the Purchase Order
      for (const line of po.lines) {
        await tx.product.update({
          where: { id: line.productId },
          data: {
            quantity: { increment: line.quantity },
          },
        });
      }

      // 3. Update PO status to RECEIVED
      await tx.purchaseOrder.update({
        where: { id: dto.purchaseOrderId },
        data: { status: POStatus.RECEIVED },
      });

      return gr;
    });
  }
}
