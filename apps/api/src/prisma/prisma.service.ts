import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({
      log: ['info', 'warn', 'error'],
    });
  }

  async onModuleInit() {
    try {
      await this.$connect();
      console.log('✅ Connected to PostgreSQL database via Prisma');
    } catch (error) {
      console.error('❌ Failed to connect to PostgreSQL database:', error.message);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
