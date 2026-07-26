import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Subject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface MessageEvent {
  data: string | object;
  id?: string;
  type?: string;
  retry?: number;
}

@Injectable()
export class NotificationService {
  // SSE channel to stream notifications in real time to connected users
  private readonly sseChannel$ = new Subject<{ tenantId: string; userId?: string; payload: any }>();

  constructor(private readonly prisma: PrismaService) {}

  // --- IN-APP NOTIFICATIONS ---
  async getNotifications(tenantId: string, userId?: string) {
    return this.prisma.notification.findMany({
      where: {
        tenantId,
        ...(userId ? { userId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markAsRead(tenantId: string, id: string) {
    const item = await this.prisma.notification.findFirst({ where: { id, tenantId } });
    if (!item) throw new NotFoundException('Notification not found');

    return this.prisma.notification.update({
      where: { id },
      data: { read: true },
    });
  }

  async createNotification(
    tenantId: string,
    dto: {
      title: string;
      message: string;
      type?: string;
      userId?: string;
    },
  ) {
    const notification = await this.prisma.notification.create({
      data: {
        title: dto.title,
        message: dto.message,
        type: dto.type || 'INFO',
        userId: dto.userId || null,
        tenantId,
      },
    });

    // Publish to the SSE stream
    this.sseChannel$.next({
      tenantId,
      userId: dto.userId,
      payload: notification,
    });

    // Simulate sending email via AWS SES / webhook dispatcher
    this.dispatchMockEmail(dto.title, dto.message, dto.userId);
    this.dispatchMockWebhook(tenantId, 'notification.created', notification);

    return notification;
  }

  // --- REAL-TIME SSE SUBSCRIPTION ---
  subscribeToEvents(tenantId: string, userId?: string): Observable<MessageEvent> {
    return this.sseChannel$.asObservable().pipe(
      // Filter events matching the correct tenant and user
      map((event) => {
        if (event.tenantId === tenantId && (!event.userId || event.userId === userId)) {
          return {
            data: event.payload,
            type: 'message',
          };
        }
        return null;
      }),
      // Filter out null events
      map((val) => val as MessageEvent)
    );
  }

  // --- MOCK INTEGRATIONS ---
  private dispatchMockEmail(title: string, message: string, userId?: string) {
    console.log(`[✉️ AWS SES Simulated Mailer] Dispatching to user ${userId || 'all-staff'}: "${title}" -> ${message}`);
  }

  private dispatchMockWebhook(tenantId: string, eventType: string, payload: any) {
    console.log(`[🔗 Webhook Dispatcher] Tenant ${tenantId} triggered event "${eventType}":`, JSON.stringify(payload));
  }
}
