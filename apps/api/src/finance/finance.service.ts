import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AccountType, JournalStatus, InvoiceType, InvoiceStatus } from '@prisma/client';

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  // --- CHART OF ACCOUNTS ---
  async getAccounts(tenantId: string) {
    return this.prisma.account.findMany({
      where: { tenantId },
      include: { children: true },
      orderBy: { code: 'asc' },
    });
  }

  async createAccount(tenantId: string, dto: { code: string; name: string; type: AccountType; parentId?: string }) {
    const existing = await this.prisma.account.findFirst({
      where: { tenantId, code: dto.code },
    });
    if (existing) {
      throw new BadRequestException(`Account with code ${dto.code} already exists`);
    }

    return this.prisma.account.create({
      data: {
        code: dto.code,
        name: dto.name,
        type: dto.type,
        parentId: dto.parentId || null,
        tenantId,
      },
    });
  }

  // --- JOURNAL ENTRIES (DOUBLE-ENTRY ACCOUNTING) ---
  async createJournalEntry(
    tenantId: string,
    dto: {
      reference: string;
      description?: string;
      date?: Date;
      lines: { accountId: string; debit: number; credit: number; description?: string }[];
    },
  ) {
    if (dto.lines.length < 2) {
      throw new BadRequestException('Journal entry must have at least 2 lines');
    }

    // Double-entry check: Sum(Debits) must equal Sum(Credits)
    let totalDebit = 0;
    let totalCredit = 0;
    for (const line of dto.lines) {
      totalDebit += line.debit;
      totalCredit += line.credit;
    }

    // Use epsilon for decimal float comparison
    if (Math.abs(totalDebit - totalCredit) > 0.001) {
      throw new BadRequestException(`Journal entry is not balanced. Total Debits: ${totalDebit}, Total Credits: ${totalCredit}`);
    }

    // Database transaction to post entries and adjust balances
    return this.prisma.$transaction(async (tx) => {
      const entry = await tx.journalEntry.create({
        data: {
          reference: dto.reference,
          description: dto.description,
          date: dto.date || new Date(),
          tenantId,
          status: JournalStatus.POSTED, // Auto-post for ease of use in demo
        },
      });

      for (const line of dto.lines) {
        await tx.journalLine.create({
          data: {
            journalEntryId: entry.id,
            accountId: line.accountId,
            debit: line.debit,
            credit: line.credit,
            description: line.description,
          },
        });

        // Update Account Balance: Assets/Expenses increase on Debit, decrease on Credit
        // Liabilities/Equity/Revenues increase on Credit, decrease on Debit.
        const acc = await tx.account.findUnique({ where: { id: line.accountId } });
        if (!acc) throw new NotFoundException(`Account ${line.accountId} not found`);

        let diff = 0;
        if (acc.type === AccountType.ASSET || acc.type === AccountType.EXPENSE) {
          diff = line.debit - line.credit;
        } else {
          diff = line.credit - line.debit;
        }

        await tx.account.update({
          where: { id: line.accountId },
          data: { balance: { increment: diff } },
        });
      }

      return entry;
    });
  }

  async getJournalEntries(tenantId: string) {
    return this.prisma.journalEntry.findMany({
      where: { tenantId },
      include: { lines: { include: { account: true } } },
      orderBy: { date: 'desc' },
    });
  }

  // --- INVOICES (AP & AR) ---
  async getInvoices(tenantId: string, type?: InvoiceType) {
    return this.prisma.invoice.findMany({
      where: { tenantId, ...(type ? { type } : {}) },
      include: { customer: true, vendor: true, lines: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createInvoice(
    tenantId: string,
    dto: {
      invoiceNumber: string;
      type: InvoiceType;
      issueDate: Date;
      dueDate: Date;
      customerId?: string;
      vendorId?: string;
      currency?: string;
      lines: { description: string; quantity: number; unitPrice: number }[];
    },
  ) {
    let subtotal = 0;
    const linesData = dto.lines.map((l) => {
      const amount = l.quantity * l.unitPrice;
      subtotal += amount;
      return {
        description: l.description,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        amount,
      };
    });

    const tax = subtotal * 0.1; // 10% tax default
    const total = subtotal + tax;

    return this.prisma.invoice.create({
      data: {
        invoiceNumber: dto.invoiceNumber,
        type: dto.type,
        status: InvoiceStatus.UNPAID,
        issueDate: dto.issueDate,
        dueDate: dto.dueDate,
        customerId: dto.customerId || null,
        vendorId: dto.vendorId || null,
        subtotal,
        tax,
        total,
        currency: dto.currency || 'USD',
        tenantId,
        lines: {
          create: linesData,
        },
      },
    });
  }

  // --- 3-WAY MATCHING (AP Automation) ---
  async performThreeWayMatch(tenantId: string, invoiceId: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { lines: true },
    });
    if (!invoice || invoice.type !== InvoiceType.PAYABLE) {
      throw new BadRequestException('Payable invoice not found for 3-way match');
    }

    // Try to find matching Purchase Order (matching reference invoiceNumber or general vendor)
    const purchaseOrder = await this.prisma.purchaseOrder.findFirst({
      where: { tenantId, vendorId: invoice.vendorId!, status: 'ORDERED' },
      include: { lines: true, goodsReceipts: true },
    });

    if (!purchaseOrder) {
      return {
        matched: false,
        reason: 'No open Purchase Order found matching vendor specifications.',
      };
    }

    // Check if goods receipt has been processed
    if (purchaseOrder.goodsReceipts.length === 0) {
      return {
        matched: false,
        reason: 'Goods Receipt not found. PO goods have not been received.',
      };
    }

    // Verify amount margins (PO Total vs Invoice Total)
    const poTotal = purchaseOrder.lines.reduce((sum, line) => sum + Number(line.amount), 0);
    const invoiceTotal = Number(invoice.total);

    // Allow 2% discrepancy margin
    const discrepancy = Math.abs(poTotal - invoiceTotal) / poTotal;
    if (discrepancy > 0.02) {
      return {
        matched: false,
        discrepancyPercentage: `${(discrepancy * 100).toFixed(2)}%`,
        reason: 'discrepancy margin between Purchase Order and Invoice exceeds 2%.',
      };
    }

    // Match success: Auto-approve invoice status to marked
    await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: { status: InvoiceStatus.PAID },
    });

    return {
      matched: true,
      purchaseOrderId: purchaseOrder.id,
      poNumber: purchaseOrder.poNumber,
      message: '3-Way Match Successful (PO -> GR -> Invoice). Invoice Approved & Settled.',
    };
  }

  // --- FINANCIAL STATEMENTS ---
  async getTrialBalance(tenantId: string) {
    const accounts = await this.prisma.account.findMany({ where: { tenantId } });
    let totalDebit = 0;
    let totalCredit = 0;
    const lines = accounts.map((acc) => {
      const balance = Number(acc.balance);
      const isDebitNature = acc.type === AccountType.ASSET || acc.type === AccountType.EXPENSE;
      
      let debit = 0;
      let credit = 0;

      if (isDebitNature) {
        if (balance >= 0) debit = balance;
        else credit = Math.abs(balance);
      } else {
        if (balance >= 0) credit = balance;
        else debit = Math.abs(balance);
      }

      totalDebit += debit;
      totalCredit += credit;

      return {
        accountId: acc.id,
        code: acc.code,
        name: acc.name,
        type: acc.type,
        debit,
        credit,
      };
    });

    return {
      lines,
      totalDebit,
      totalCredit,
      balanced: Math.abs(totalDebit - totalCredit) < 0.01,
    };
  }

  async getProfitAndLoss(tenantId: string) {
    const accounts = await this.prisma.account.findMany({ where: { tenantId } });
    let totalRevenue = 0;
    let totalExpense = 0;

    const revenues = accounts
      .filter((acc) => acc.type === AccountType.REVENUE)
      .map((acc) => {
        totalRevenue += Number(acc.balance);
        return { name: acc.name, code: acc.code, balance: Number(acc.balance) };
      });

    const expenses = accounts
      .filter((acc) => acc.type === AccountType.EXPENSE)
      .map((acc) => {
        totalExpense += Number(acc.balance);
        return { name: acc.name, code: acc.code, balance: Number(acc.balance) };
      });

    return {
      revenues,
      expenses,
      totalRevenue,
      totalExpense,
      netIncome: totalRevenue - totalExpense,
    };
  }

  async getBalanceSheet(tenantId: string) {
    const accounts = await this.prisma.account.findMany({ where: { tenantId } });
    let totalAssets = 0;
    let totalLiabilities = 0;
    let totalEquity = 0;

    const assets = accounts
      .filter((acc) => acc.type === AccountType.ASSET)
      .map((acc) => {
        totalAssets += Number(acc.balance);
        return { name: acc.name, code: acc.code, balance: Number(acc.balance) };
      });

    const liabilities = accounts
      .filter((acc) => acc.type === AccountType.LIABILITY)
      .map((acc) => {
        totalLiabilities += Number(acc.balance);
        return { name: acc.name, code: acc.code, balance: Number(acc.balance) };
      });

    const equity = accounts
      .filter((acc) => acc.type === AccountType.EQUITY)
      .map((acc) => {
        totalEquity += Number(acc.balance);
        return { name: acc.name, code: acc.code, balance: Number(acc.balance) };
      });

    return {
      assets,
      liabilities,
      equity,
      totalAssets,
      totalLiabilities,
      totalEquity,
      balanced: Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 1.00,
    };
  }

  // --- FX EXCHANGE RATES CLIENT ---
  async getFxRates(baseCurrency: string = 'USD') {
    // Simulated daily OpenExchangeRates response
    const mockRates: Record<string, number> = {
      USD: 1.0,
      EUR: 0.92,
      GBP: 0.78,
      JPY: 156.45,
      CAD: 1.36,
      AUD: 1.51,
    };

    if (!(baseCurrency in mockRates)) {
      throw new BadRequestException(`Base currency ${baseCurrency} not supported`);
    }

    const baseVal = mockRates[baseCurrency];
    const rates: Record<string, number> = {};
    for (const [k, v] of Object.entries(mockRates)) {
      rates[k] = Number((v / baseVal).toFixed(4));
    }

    return {
      base: baseCurrency,
      date: new Date().toISOString().split('T')[0],
      rates,
    };
  }

  // --- INVOICE OCR (AI VISION SIMULATION) ---
  async performInvoiceOcr(tenantId: string, base64Image: string) {
    if (!base64Image) {
      throw new BadRequestException('No image file or payload provided for OCR');
    }

    // Simulate AI extraction response after 500ms
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Simulated OCR parsing logic
    const extractedData = {
      invoiceNumber: `OCR-INV-${Math.floor(100000 + Math.random() * 900000)}`,
      vendorName: 'Apex Industrial Parts',
      issueDate: new Date(),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days out
      total: 1650.00,
      currency: 'USD',
      lines: [
        { description: 'Titanium Widget A (OCR Scanned)', quantity: 10, unitPrice: 150.00 },
        { description: 'Optics Sensor Module C (OCR Scanned)', quantity: 3, unitPrice: 50.00 },
      ],
    };

    // Find vendor by name
    let vendor = await this.prisma.vendor.findFirst({
      where: { tenantId, name: { contains: extractedData.vendorName, mode: 'insensitive' } },
    });

    if (!vendor) {
      // If vendor not found, auto-create it
      vendor = await this.prisma.vendor.create({
        data: {
          name: extractedData.vendorName,
          contactName: 'AI Onboarded Vendor',
          tenantId,
        },
      });
    }

    // Create Draft Payable Invoice in ledger database
    const invoice = await this.createInvoice(tenantId, {
      invoiceNumber: extractedData.invoiceNumber,
      type: InvoiceType.PAYABLE,
      issueDate: extractedData.issueDate,
      dueDate: extractedData.dueDate,
      vendorId: vendor.id,
      currency: extractedData.currency,
      lines: extractedData.lines,
    });

    return {
      success: true,
      message: 'AI Invoice OCR Processing complete. Draft invoice registered.',
      extractedData: {
        vendorName: vendor.name,
        invoiceNumber: invoice.invoiceNumber,
        total: Number(invoice.total),
        currency: invoice.currency,
        lines: extractedData.lines,
      },
      invoice,
    };
  }
}
