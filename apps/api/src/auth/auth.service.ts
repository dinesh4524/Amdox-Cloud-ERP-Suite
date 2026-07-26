import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { RoleEnum } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(email: string, pass: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });
    if (user && (await bcrypt.compare(pass, user.passwordHash))) {
      const { passwordHash, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: any) {
    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
      tenantId: user.tenantId,
    };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        tenantId: user.tenantId,
      },
    };
  }

  async register(dto: {
    email: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    role?: RoleEnum;
    tenantName?: string;
  }) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(dto.passwordHash, salt);

    // If tenantName is passed, create a new tenant, else attach to default tenant
    let tenantId = 'default-tenant-uuid';
    if (dto.tenantName) {
      const newTenant = await this.prisma.tenant.create({
        data: {
          name: dto.tenantName,
          status: 'ACTIVE',
        },
      });
      tenantId = newTenant.id;
    }

    const newUser = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash: hash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: dto.role || RoleEnum.EMPLOYEE,
        tenantId: tenantId,
      },
    });

    // Also automatically create an employee profile for them
    await this.prisma.employee.create({
      data: {
        employeeCode: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        hireDate: new Date(),
        salary: 4000.00,
        jobTitle: dto.role ? String(dto.role).replace('_', ' ') : 'Associate',
        userId: newUser.id,
        tenantId: tenantId,
      },
    });

    const { passwordHash, ...userResult } = newUser;
    return userResult;
  }
}
