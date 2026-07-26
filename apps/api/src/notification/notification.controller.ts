import { Controller, Get, Post, Put, Body, Param, Request, UseGuards, Sse, Query } from '@nestjs/common';
import { NotificationService, MessageEvent } from './notification.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { TenantRequest } from '../middleware/tenant.middleware';
import { Observable } from 'rxjs';

class CreateNotificationDto {
  title: string;
  message: string;
  type?: string;
  userId?: string;
}

@ApiTags('Notifications')
@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List notifications for current tenant' })
  async getNotifications(@Request() req: TenantRequest) {
    return this.notificationService.getNotifications(req.tenantId!, req.user?.userId);
  }

  @Put(':id/read')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mark alert notification as read' })
  async markRead(@Request() req: TenantRequest, @Param('id') id: string) {
    return this.notificationService.markAsRead(req.tenantId!, id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Trigger a new custom notification/broadcast' })
  async createNotification(@Request() req: TenantRequest, @Body() dto: CreateNotificationDto) {
    return this.notificationService.createNotification(req.tenantId!, dto);
  }

  @Sse('stream')
  @ApiOperation({ summary: 'Subscribe to real-time events via Server-Sent Events (SSE)' })
  streamEvents(@Query('token') token: string, @Request() req: any): Observable<MessageEvent> {
    // Note: Since SSE requests are often sent via browser EventSource, they may bypass authorization headers.
    // For convenience we support extracting tenantId via query parameter or header, or standard default
    const tenantId = req.query?.tenantId as string || 'default-tenant-uuid';
    const userId = req.query?.userId as string;
    return this.notificationService.subscribeToEvents(tenantId, userId);
  }
}
