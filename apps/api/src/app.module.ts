import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { FinanceModule } from './finance/finance.module';
import { HrModule } from './hr/hr.module';
import { InventoryModule } from './inventory/inventory.module';
import { ProjectModule } from './project/project.module';
import { NotificationModule } from './notification/notification.module';
import { ForecastingModule } from './forecasting/forecasting.module';
import { TenantMiddleware } from './middleware/tenant.middleware';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    FinanceModule,
    HrModule,
    InventoryModule,
    ProjectModule,
    NotificationModule,
    ForecastingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(TenantMiddleware)
      .forRoutes('*');
  }
}
