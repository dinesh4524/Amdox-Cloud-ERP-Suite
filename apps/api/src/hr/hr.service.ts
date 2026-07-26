import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmployeeStatus, AttendanceStatus, LeaveStatus, PayrollStatus } from '@prisma/client';

@Injectable()
export class HrService {
  constructor(private readonly prisma: PrismaService) {}

  // --- EMPLOYEES ---
  async getEmployees(tenantId: string) {
    return this.prisma.employee.findMany({
      where: { tenantId },
      include: { department: true },
      orderBy: { employeeCode: 'asc' },
    });
  }

  async getEmployeeById(tenantId: string, id: string) {
    const emp = await this.prisma.employee.findFirst({
      where: { id, tenantId },
      include: { department: true, attendances: true, leaves: true, payrolls: true },
    });
    if (!emp) throw new NotFoundException(`Employee with ID ${id} not found`);
    return emp;
  }

  async createEmployee(
    tenantId: string,
    dto: {
      employeeCode: string;
      firstName: string;
      lastName: string;
      email: string;
      phone?: string;
      hireDate: Date;
      salary: number;
      jobTitle?: string;
      departmentId?: string;
    },
  ) {
    const existing = await this.prisma.employee.findFirst({
      where: { tenantId, employeeCode: dto.employeeCode },
    });
    if (existing) {
      throw new BadRequestException(`Employee Code ${dto.employeeCode} already exists`);
    }

    return this.prisma.employee.create({
      data: {
        ...dto,
        tenantId,
        status: EmployeeStatus.ACTIVE,
      },
    });
  }

  async updateEmployee(
    tenantId: string,
    id: string,
    dto: Partial<{
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
      salary: number;
      jobTitle: string;
      departmentId: string;
      status: EmployeeStatus;
    }>,
  ) {
    await this.getEmployeeById(tenantId, id); // Verify existence
    return this.prisma.employee.update({
      where: { id },
      data: dto,
    });
  }

  // --- DEPARTMENTS ---
  async getDepartments(tenantId: string) {
    return this.prisma.department.findMany({
      where: { tenantId },
      include: { _count: { select: { employees: true } } },
    });
  }

  async createDepartment(tenantId: string, name: string) {
    const existing = await this.prisma.department.findFirst({
      where: { tenantId, name },
    });
    if (existing) throw new BadRequestException(`Department ${name} already exists`);

    return this.prisma.department.create({
      data: { name, tenantId },
    });
  }

  // --- ATTENDANCE ---
  async getAttendances(tenantId: string, dateStr?: string) {
    const queryDate = dateStr ? new Date(dateStr) : new Date();
    // Zero out hours for matching date
    queryDate.setUTCHours(0, 0, 0, 0);

    return this.prisma.attendance.findMany({
      where: {
        tenantId,
        date: {
          gte: queryDate,
          lt: new Date(queryDate.getTime() + 24 * 60 * 60 * 1000),
        },
      },
      include: { employee: true },
    });
  }

  async recordClockIn(tenantId: string, employeeId: string) {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    // Verify employee
    const emp = await this.prisma.employee.findFirst({ where: { id: employeeId, tenantId } });
    if (!emp) throw new NotFoundException('Employee not found');

    const existing = await this.prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId, date: today } },
    });

    if (existing) {
      throw new BadRequestException('Clock-in already recorded for today');
    }

    return this.prisma.attendance.create({
      data: {
        employeeId,
        date: today,
        clockIn: new Date(),
        status: AttendanceStatus.PRESENT,
        tenantId,
      },
    });
  }

  async recordClockOut(tenantId: string, employeeId: string) {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const attendance = await this.prisma.attendance.findUnique({
      where: { employeeId_date: { employeeId, date: today } },
    });

    if (!attendance) {
      throw new BadRequestException('No clock-in record found for today. Please clock in first.');
    }

    return this.prisma.attendance.update({
      where: { id: attendance.id },
      data: {
        clockOut: new Date(),
      },
    });
  }

  // --- LEAVE MANAGEMENT ---
  async getLeaves(tenantId: string) {
    return this.prisma.leave.findMany({
      where: { tenantId },
      include: { employee: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async requestLeave(
    tenantId: string,
    dto: { employeeId: string; startDate: Date; endDate: Date; type: string },
  ) {
    return this.prisma.leave.create({
      data: {
        ...dto,
        status: LeaveStatus.PENDING,
        tenantId,
      },
    });
  }

  async approveLeave(tenantId: string, leaveId: string, approve: boolean) {
    const leave = await this.prisma.leave.findFirst({ where: { id: leaveId, tenantId } });
    if (!leave) throw new NotFoundException('Leave request not found');

    return this.prisma.leave.update({
      where: { id: leaveId },
      data: {
        status: approve ? LeaveStatus.APPROVED : LeaveStatus.REJECTED,
      },
    });
  }

  // --- PAYROLL ENGINE ---
  async calculatePayrollRun(
    tenantId: string,
    dto: { payPeriodStart: Date; payPeriodEnd: Date; departmentId?: string },
  ) {
    // Fetch active employees
    const employees = await this.prisma.employee.findMany({
      where: {
        tenantId,
        status: EmployeeStatus.ACTIVE,
        ...(dto.departmentId ? { departmentId: dto.departmentId } : {}),
      },
    });

    const payrollsCreated = [];

    // Calculate gross to net for each employee
    for (const emp of employees) {
      const basicSalary = Number(emp.salary);
      
      // Allowances: mock bonus / allowances
      const allowances = basicSalary * 0.10; // 10% basic allowance
      
      // Deductions: 12% income tax + 5% social security
      const taxDeduction = basicSalary * 0.12;
      const socialSecurity = basicSalary * 0.05;
      const deductions = taxDeduction + socialSecurity;

      const netPay = basicSalary + allowances - deductions;

      // Upsert payroll item
      const payroll = await this.prisma.payroll.create({
        data: {
          employeeId: emp.id,
          payPeriodStart: dto.payPeriodStart,
          payPeriodEnd: dto.payPeriodEnd,
          basicSalary,
          allowances,
          deductions,
          netPay,
          status: PayrollStatus.DRAFT,
          tenantId,
        },
        include: { employee: true },
      });

      payrollsCreated.push(payroll);
    }

    return payrollsCreated;
  }

  async payPayroll(tenantId: string, payrollId: string) {
    const pr = await this.prisma.payroll.findFirst({ where: { id: payrollId, tenantId } });
    if (!pr) throw new NotFoundException('Payroll item not found');

    return this.prisma.payroll.update({
      where: { id: payrollId },
      data: {
        status: PayrollStatus.PAID,
        paidAt: new Date(),
      },
      include: { employee: true },
    });
  }

  async getPayrollHistory(tenantId: string) {
    return this.prisma.payroll.findMany({
      where: { tenantId },
      include: { employee: true },
      orderBy: { payPeriodEnd: 'desc' },
    });
  }

  // --- Payslip PDF generator (Mock Base64 PDF structure) ---
  async getPayslipPdf(tenantId: string, payrollId: string) {
    const pr = await this.prisma.payroll.findFirst({
      where: { id: payrollId, tenantId },
      include: { employee: { include: { department: true } } },
    });
    if (!pr) throw new NotFoundException('Payroll item not found');

    // Return payslip detailed metadata that can be rendered on frontend or exported
    const payslipHTML = `
      <div style="font-family: Arial, sans-serif; padding: 40px; color: #333;">
        <h2 style="border-bottom: 2px solid #6366f1; padding-bottom: 10px;">PAYSLIP</h2>
        <table style="width: 100%; margin-bottom: 20px;">
          <tr>
            <td><strong>Employee:</strong> ${pr.employee.firstName} ${pr.employee.lastName}</td>
            <td><strong>Employee Code:</strong> ${pr.employee.employeeCode}</td>
          </tr>
          <tr>
            <td><strong>Department:</strong> ${pr.employee.department?.name || 'N/A'}</td>
            <td><strong>Role:</strong> ${pr.employee.jobTitle || 'N/A'}</td>
          </tr>
          <tr>
            <td><strong>Pay Period:</strong> ${pr.payPeriodStart.toISOString().split('T')[0]} to ${pr.payPeriodEnd.toISOString().split('T')[0]}</td>
            <td><strong>Payment Date:</strong> ${pr.paidAt ? pr.paidAt.toISOString().split('T')[0] : 'PENDING'}</td>
          </tr>
        </table>
        <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
          <thead>
            <tr style="background-color: #f3f4f6;">
              <th style="padding: 10px; border: 1px solid #e5e7eb; text-align: left;">Earnings</th>
              <th style="padding: 10px; border: 1px solid #e5e7eb; text-align: right;">Amount ($)</th>
              <th style="padding: 10px; border: 1px solid #e5e7eb; text-align: left;">Deductions</th>
              <th style="padding: 10px; border: 1px solid #e5e7eb; text-align: right;">Amount ($)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding: 10px; border: 1px solid #e5e7eb;">Basic Salary</td>
              <td style="padding: 10px; border: 1px solid #e5e7eb; text-align: right;">${Number(pr.basicSalary).toFixed(2)}</td>
              <td style="padding: 10px; border: 1px solid #e5e7eb;">Taxes & Insurance</td>
              <td style="padding: 10px; border: 1px solid #e5e7eb; text-align: right;">${Number(pr.deductions).toFixed(2)}</td>
            </tr>
            <tr>
              <td style="padding: 10px; border: 1px solid #e5e7eb;">Allowances</td>
              <td style="padding: 10px; border: 1px solid #e5e7eb; text-align: right;">${Number(pr.allowances).toFixed(2)}</td>
              <td style="padding: 10px; border: 1px solid #e5e7eb;">-</td>
              <td style="padding: 10px; border: 1px solid #e5e7eb; text-align: right;">0.00</td>
            </tr>
            <tr style="font-weight: bold; background-color: #f3f4f6;">
              <td style="padding: 10px; border: 1px solid #e5e7eb;">Gross Earnings</td>
              <td style="padding: 10px; border: 1px solid #e5e7eb; text-align: right;">${(Number(pr.basicSalary) + Number(pr.allowances)).toFixed(2)}</td>
              <td style="padding: 10px; border: 1px solid #e5e7eb;">Total Deductions</td>
              <td style="padding: 10px; border: 1px solid #e5e7eb; text-align: right;">${Number(pr.deductions).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
        <h3 style="text-align: right; margin-top: 30px;">NET PAY: $${Number(pr.netPay).toFixed(2)}</h3>
      </div>
    `;

    return {
      payrollId: pr.id,
      html: payslipHTML,
      // Create a base64 string of the plain HTML as a mock PDF blob
      pdfBase64: Buffer.from(payslipHTML).toString('base64'),
    };
  }
}
