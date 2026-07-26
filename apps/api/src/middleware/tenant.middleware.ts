import { Injectable, NestMiddleware, BadRequestException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

// Extend Express Request type locally for tenancy context
export interface TenantRequest extends Request {
  tenantId?: string;
  user?: {
    userId: string;
    email: string;
    role: string;
    tenantId: string;
  };
}

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: TenantRequest, res: Response, next: NextFunction) {
    // 1. Try to extract from custom header (e.g. for development or admin CLI requests)
    let tenantId = req.headers['x-tenant-id'] as string;

    // 2. Try to extract from user context if already populated by auth guard
    if (req.user && req.user.tenantId) {
      tenantId = req.user.tenantId;
    }

    // 3. Fallback for public routes
    const publicPaths = ['/api/auth/login', '/api/auth/register', '/api/health', '/api/docs', '/api-docs'];
    const isPublic = publicPaths.some(path => req.path.startsWith(path));

    if (!tenantId && !isPublic) {
      // For testing convenience, if no header is passed, default to our seeded tenant
      tenantId = 'default-tenant-uuid';
    }

    req.tenantId = tenantId;
    next();
  }
}
