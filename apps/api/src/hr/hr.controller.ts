import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Request, HttpStatus, HttpCode } from '@nestjs/common';
import { HrService } from './hr.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RoleEnum, EmployeeStatus } from '@prisma/client';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TenantRequest } from '../middleware/tenant.middleware';

class CreateEmployeeDto {
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  hireDate: Date;
  salary: number;
  jobTitle?: string;
  departmentId?: string;
}

class UpdateEmployeeDto {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  salary?: number;
  jobTitle?: string;
  departmentId?: string;
  status?: EmployeeStatus;
}

class CreateDepartmentDto {
  name: string;
}

class RequestLeaveDto {
  employeeId: string;
  startDate: Date;
  endDate: Date;
  type: string;
}

class RunPayrollDto {
  payPeriodStart: Date;
  payPeriodEnd: Date;
  departmentId?: string;
}

@ApiTags('HR & Payroll')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('hr')
export class HrController {
  constructor(private readonly hrService: HrService) {}

  @Get('employees')
  @ApiOperation({ summary: 'List all employee profiles' })
  async getEmployees(@Request() req: TenantRequest) {
    return this.hrService.getEmployees(req.tenantId!);
  }

  @Get('employees/:id')
  @ApiOperation({ summary: 'Get employee detail with attendances & pay history' })
  async getEmployeeById(@Request() req: TenantRequest, @Param('id') id: string) {
    return this.hrService.getEmployeeById(req.tenantId!, id);
  }

  @Post('employees')
  @Roles(RoleEnum.HR_MANAGER)
  @ApiOperation({ summary: 'Onboard a new employee' })
  async createEmployee(@Request() req: TenantRequest, @Body() dto: CreateEmployeeDto) {
    return this.hrService.createEmployee(req.tenantId!, dto);
  }

  @Put('employees/:id')
  @Roles(RoleEnum.HR_MANAGER)
  @ApiOperation({ summary: 'Update employee parameters' })
  async updateEmployee(@Request() req: TenantRequest, @Param('id') id: string, @Body() dto: UpdateEmployeeDto) {
    return this.hrService.updateEmployee(req.tenantId!, id, dto);
  }

  @Get('departments')
  @ApiOperation({ summary: 'List all department codes' })
  async getDepartments(@Request() req: TenantRequest) {
    return this.hrService.getDepartments(req.tenantId!);
  }

  @Post('departments')
  @Roles(RoleEnum.HR_MANAGER)
  @ApiOperation({ summary: 'Create a new organizational department' })
  async createDepartment(@Request() req: TenantRequest, @Body() dto: CreateDepartmentDto) {
    return this.hrService.createDepartment(req.tenantId!, dto.name);
  }

  @Get('attendance')
  @ApiOperation({ summary: 'Fetch daily clock records' })
  async getAttendance(@Request() req: TenantRequest, @Query('date') date?: string) {
    return this.hrService.getAttendances(req.tenantId!, date);
  }

  @Post('attendance/clock-in')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clock in employee for today' })
  async clockIn(@Request() req: TenantRequest, @Body('employeeId') employeeId: string) {
    return this.hrService.recordClockIn(req.tenantId!, employeeId);
  }

  @Post('attendance/clock-out')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clock out employee for today' })
  async clockOut(@Request() req: TenantRequest, @Body('employeeId') employeeId: string) {
    return this.hrService.recordClockOut(req.tenantId!, employeeId);
  }

  @Get('leaves')
  @ApiOperation({ summary: 'Fetch leaves dashboard' })
  async getLeaves(@Request() req: TenantRequest) {
    return this.hrService.getLeaves(req.tenantId!);
  }

  @Post('leaves')
  @ApiOperation({ summary: 'Submit a new leave request' })
  async requestLeave(@Request() req: TenantRequest, @Body() dto: RequestLeaveDto) {
    return this.hrService.requestLeave(req.tenantId!, dto);
  }

  @Post('leaves/:id/approve')
  @Roles(RoleEnum.HR_MANAGER)
  @ApiOperation({ summary: 'Approve or Reject leave request' })
  async approveLeave(@Request() req: TenantRequest, @Param('id') id: string, @Body('approve') approve: boolean) {
    return this.hrService.approveLeave(req.tenantId!, id, approve);
  }

  @Post('payroll/run')
  @Roles(RoleEnum.HR_MANAGER)
  @ApiOperation({ summary: 'Trigger a batch gross-to-net payroll run' })
  async runPayroll(@Request() req: TenantRequest, @Body() dto: RunPayrollDto) {
    return this.hrService.calculatePayrollRun(req.tenantId!, dto);
  }

  @Post('payroll/:id/pay')
  @Roles(RoleEnum.HR_MANAGER)
  @ApiOperation({ summary: 'Disburse payroll and mark as PAID' })
  async payPayroll(@Request() req: TenantRequest, @Param('id') id: string) {
    return this.hrService.payPayroll(req.tenantId!, id);
  }

  @Get('payroll/history')
  @ApiOperation({ summary: 'List salary disbursement logs' })
  async getPayrollHistory(@Request() req: TenantRequest) {
    return this.hrService.getPayrollHistory(req.tenantId!);
  }

  @Get('payroll/:id/payslip')
  @ApiOperation({ summary: 'Generate detailed payslip PDF payload' })
  async getPayslip(@Request() req: TenantRequest, @Param('id') id: string) {
    return this.hrService.getPayslipPdf(req.tenantId!, id);
  }
}
