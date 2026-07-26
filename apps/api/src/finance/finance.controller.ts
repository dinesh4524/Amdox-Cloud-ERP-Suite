import { Controller, Get, Post, Body, Param, Query, UseGuards, Request } from '@nestjs/common';
import { FinanceService } from './finance.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleEnum, AccountType, InvoiceType } from '@prisma/client';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TenantRequest } from '../middleware/tenant.middleware';

class CreateAccountDto {
  code: string;
  name: string;
  type: AccountType;
  parentId?: string;
}

class CreateJournalEntryDto {
  reference: string;
  description?: string;
  date?: Date;
  lines: { accountId: string; debit: number; credit: number; description?: string }[];
}

class CreateInvoiceDto {
  invoiceNumber: string;
  type: InvoiceType;
  issueDate: Date;
  dueDate: Date;
  customerId?: string;
  vendorId?: string;
  currency?: string;
  lines: { description: string; quantity: number; unitPrice: number }[];
}

@ApiTags('Finance & Ledger')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('accounts')
  @ApiOperation({ summary: 'Retrieve Chart of Accounts' })
  async getAccounts(@Request() req: TenantRequest) {
    return this.financeService.getAccounts(req.tenantId!);
  }

  @Post('accounts')
  @Roles(RoleEnum.FINANCE_MANAGER)
  @ApiOperation({ summary: 'Create a new ledger account' })
  async createAccount(@Request() req: TenantRequest, @Body() dto: CreateAccountDto) {
    return this.financeService.createAccount(req.tenantId!, dto);
  }

  @Get('journals')
  @ApiOperation({ summary: 'List all double-entry journal logs' })
  async getJournals(@Request() req: TenantRequest) {
    return this.financeService.getJournalEntries(req.tenantId!);
  }

  @Post('journals')
  @Roles(RoleEnum.FINANCE_MANAGER)
  @ApiOperation({ summary: 'Post a balanced double-entry journal entry' })
  async createJournal(@Request() req: TenantRequest, @Body() dto: CreateJournalEntryDto) {
    return this.financeService.createJournalEntry(req.tenantId!, dto);
  }

  @Get('invoices')
  @ApiOperation({ summary: 'List sales (receivable) or purchase (payable) invoices' })
  async getInvoices(@Request() req: TenantRequest, @Query('type') type?: InvoiceType) {
    return this.financeService.getInvoices(req.tenantId!, type);
  }

  @Post('invoices')
  @Roles(RoleEnum.FINANCE_MANAGER)
  @ApiOperation({ summary: 'Create an AR/AP invoice' })
  async createInvoice(@Request() req: TenantRequest, @Body() dto: CreateInvoiceDto) {
    return this.financeService.createInvoice(req.tenantId!, dto);
  }

  @Post('invoices/ocr')
  @Roles(RoleEnum.FINANCE_MANAGER)
  @ApiOperation({ summary: 'Process an invoice image using AI OCR scanning and auto-generate draft' })
  async performOcr(@Request() req: TenantRequest, @Body('base64Image') base64Image: string) {
    return this.financeService.performInvoiceOcr(req.tenantId!, base64Image);
  }

  @Post('invoices/:id/three-way-match')
  @Roles(RoleEnum.FINANCE_MANAGER)
  @ApiOperation({ summary: 'Trigger 3-way automated matching (Invoice vs PO vs GR)' })
  async matchInvoice(@Request() req: TenantRequest, @Param('id') id: string) {
    return this.financeService.performThreeWayMatch(req.tenantId!, id);
  }

  @Get('reports/trial-balance')
  @ApiOperation({ summary: 'Calculate and check general ledger Trial Balance' })
  async getTrialBalance(@Request() req: TenantRequest) {
    return this.financeService.getTrialBalance(req.tenantId!);
  }

  @Get('reports/profit-loss')
  @ApiOperation({ summary: 'Generate Profit and Loss (Income) Statement' })
  async getProfitLoss(@Request() req: TenantRequest) {
    return this.financeService.getProfitAndLoss(req.tenantId!);
  }

  @Get('reports/balance-sheet')
  @ApiOperation({ summary: 'Generate Balance Sheet' })
  async getBalanceSheet(@Request() req: TenantRequest) {
    return this.financeService.getBalanceSheet(req.tenantId!);
  }
}
