export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface TenantContext {
  tenantId: string;
  name: string;
}

export interface UserSession {
  userId: string;
  email: string;
  role: string;
  tenantId: string;
}

export const ERP_ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  TENANT_ADMIN: 'TENANT_ADMIN',
  FINANCE_MANAGER: 'FINANCE_MANAGER',
  HR_MANAGER: 'HR_MANAGER',
  INVENTORY_MANAGER: 'INVENTORY_MANAGER',
  PROJECT_MANAGER: 'PROJECT_MANAGER',
  EMPLOYEE: 'EMPLOYEE',
  VIEWER: 'VIEWER',
  AUDITOR: 'AUDITOR',
} as const;

export type ErpRole = typeof ERP_ROLES[keyof typeof ERP_ROLES];
