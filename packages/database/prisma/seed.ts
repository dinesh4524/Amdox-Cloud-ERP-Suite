import { PrismaClient, RoleEnum, AccountType } from '@prisma/client';

const prisma = new PrismaClient();

// Pre-computed BCrypt hash for "Password123!"
const PASSWORD_HASH = '$2a$10$R9hfcRR5JD7M.1O/RkKae.h2d8gSg/1Htb6gqZq03q6Z1Vf0u.oG.';

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Create Default Tenant
  const tenant = await prisma.tenant.upsert({
    where: { id: 'default-tenant-uuid' },
    update: {},
    create: {
      id: 'default-tenant-uuid',
      name: 'Amdox Corp',
      domain: 'amdox.com',
      status: 'ACTIVE',
    },
  });
  console.log(`Tenant created: ${tenant.name} (${tenant.id})`);

  // 2. Create Users for the Tenant
  const usersData = [
    {
      email: 'admin@amdox.com',
      firstName: 'Amdox',
      lastName: 'Admin',
      role: RoleEnum.SUPER_ADMIN,
    },
    {
      email: 'finance@amdox.com',
      firstName: 'Sarah',
      lastName: 'Lopez',
      role: RoleEnum.FINANCE_MANAGER,
    },
    {
      email: 'hr@amdox.com',
      firstName: 'David',
      lastName: 'Kim',
      role: RoleEnum.HR_MANAGER,
    },
    {
      email: 'inventory@amdox.com',
      firstName: 'Marcus',
      lastName: 'Vance',
      role: RoleEnum.INVENTORY_MANAGER,
    },
    {
      email: 'project@amdox.com',
      firstName: 'Elena',
      lastName: 'Rostova',
      role: RoleEnum.PROJECT_MANAGER,
    },
    {
      email: 'employee@amdox.com',
      firstName: 'John',
      lastName: 'Doe',
      role: RoleEnum.EMPLOYEE,
    },
  ];

  for (const u of usersData) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        passwordHash: PASSWORD_HASH,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        tenantId: tenant.id,
      },
    });
    console.log(`User created: ${user.email} as ${user.role}`);
  }

  // 3. Create Chart of Accounts
  const accountsData = [
    { code: '1000', name: 'Cash and Cash Equivalents', type: AccountType.ASSET, balance: 1000000.00 },
    { code: '1200', name: 'Accounts Receivable', type: AccountType.ASSET, balance: 50000.00 },
    { code: '1400', name: 'Inventory Asset', type: AccountType.ASSET, balance: 250000.00 },
    { code: '2000', name: 'Accounts Payable', type: AccountType.LIABILITY, balance: 35000.00 },
    { code: '3000', name: 'Retained Earnings', type: AccountType.EQUITY, balance: 1015000.00 },
    { code: '4000', name: 'Product Sales Revenue', type: AccountType.REVENUE, balance: 250000.00 },
    { code: '5000', name: 'Cost of Goods Sold (COGS)', type: AccountType.EXPENSE, balance: 125000.00 },
    { code: '5100', name: 'Salary and Wages Expense', type: AccountType.EXPENSE, balance: 75000.00 },
  ];

  for (const acc of accountsData) {
    await prisma.account.upsert({
      where: { tenantId_code: { tenantId: tenant.id, code: acc.code } },
      update: { balance: acc.balance },
      create: {
        code: acc.code,
        name: acc.name,
        type: acc.type,
        balance: acc.balance,
        tenantId: tenant.id,
      },
    });
  }
  console.log('Chart of Accounts seeded.');

  // 4. Create HR Departments
  const departmentsData = ['Engineering', 'Finance', 'Human Resources', 'Supply Chain'];
  const depts: Record<string, any> = {};

  for (const dName of departmentsData) {
    const dept = await prisma.department.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: dName } },
      update: {},
      create: {
        name: dName,
        tenantId: tenant.id,
      },
    });
    depts[dName] = dept;
  }
  console.log('HR Departments seeded.');

  // 5. Create Employees
  const employeesData = [
    {
      employeeCode: 'EMP-001',
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@amdox.com',
      hireDate: new Date('2024-01-15'),
      salary: 8500.00,
      jobTitle: 'Senior Software Engineer',
      deptName: 'Engineering',
      userEmail: 'employee@amdox.com',
    },
    {
      employeeCode: 'EMP-002',
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@amdox.com',
      hireDate: new Date('2024-02-10'),
      salary: 6200.00,
      jobTitle: 'HR Specialist',
      deptName: 'Human Resources',
    },
  ];

  for (const emp of employeesData) {
    let linkedUser: any = null;
    if (emp.userEmail) {
      linkedUser = await prisma.user.findUnique({ where: { email: emp.userEmail } });
    }

    await prisma.employee.upsert({
      where: { tenantId_employeeCode: { tenantId: tenant.id, employeeCode: emp.employeeCode } },
      update: {},
      create: {
        employeeCode: emp.employeeCode,
        firstName: emp.firstName,
        lastName: emp.lastName,
        email: emp.email,
        hireDate: emp.hireDate,
        salary: emp.salary,
        jobTitle: emp.jobTitle,
        departmentId: depts[emp.deptName]?.id,
        userId: linkedUser?.id || null,
        tenantId: tenant.id,
      },
    });
  }
  console.log('Employees seeded.');

  // 6. Create Warehouses
  const warehouse = await prisma.warehouse.upsert({
    where: { tenantId_name: { tenantId: tenant.id, name: 'Chicago Central WH' } },
    update: {},
    create: {
      name: 'Chicago Central WH',
      location: '123 Logistics Way, Chicago IL',
      tenantId: tenant.id,
    },
  });
  console.log(`Warehouse seeded: ${warehouse.name}`);

  // 7. Create Products
  const productsData = [
    { sku: 'SKU-WIDGET-A', name: 'Titanium Widget A', price: 150.00, quantity: 500, reorderPoint: 50 },
    { sku: 'SKU-WIDGET-B', name: 'Carbon Fiber Widget B', price: 299.99, quantity: 200, reorderPoint: 30 },
    { sku: 'SKU-MODULE-C', name: 'Optics Sensor Module C', price: 45.50, quantity: 1500, reorderPoint: 200 },
  ];

  for (const prod of productsData) {
    await prisma.product.upsert({
      where: { tenantId_sku: { tenantId: tenant.id, sku: prod.sku } },
      update: { quantity: prod.quantity },
      create: {
        sku: prod.sku,
        name: prod.name,
        price: prod.price,
        quantity: prod.quantity,
        reorderPoint: prod.reorderPoint,
        warehouseId: warehouse.id,
        tenantId: tenant.id,
      },
    });
  }
  console.log('Products seeded.');

  // 8. Create Vendors & Customers
  const vendor = await prisma.vendor.upsert({
    where: { tenantId_name: { tenantId: tenant.id, name: 'Apex Industrial Parts' } },
    update: {},
    create: {
      name: 'Apex Industrial Parts',
      contactName: 'Alice Johnson',
      email: 'sales@apexparts.com',
      phone: '+1 (555) 123-4567',
      tenantId: tenant.id,
    },
  });

  const customer = await prisma.customer.upsert({
    where: { tenantId_name: { tenantId: tenant.id, name: 'North America Aerospace' } },
    update: {},
    create: {
      name: 'North America Aerospace',
      contactName: 'Robert Carter',
      email: 'procurement@na-aero.com',
      phone: '+1 (555) 987-6543',
      tenantId: tenant.id,
    },
  });
  console.log(`Vendor (${vendor.name}) and Customer (${customer.name}) seeded.`);

  // 9. Create Projects
  const project = await prisma.project.create({
    data: {
      name: 'NextGen ERP Implementation',
      description: 'Deploying the Amdox Enterprise ERP Suite across corporate branches.',
      startDate: new Date(),
      endDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000), // 180 days out
      status: 'IN_PROGRESS',
      budget: 250000.00,
      tenantId: tenant.id,
      tasks: {
        create: [
          {
            name: 'Initialize Repository & Dev Environment',
            description: 'Scaffold Next.js, NestJS, and Python AI forecasting service.',
            status: 'DONE',
            priority: 'HIGH',
            tenantId: tenant.id,
          },
          {
            name: 'Configure Auth Gateway & Keycloak',
            description: 'Establish SSO routes, JWT verification, and RBAC decorator policies.',
            status: 'IN_PROGRESS',
            priority: 'HIGH',
            tenantId: tenant.id,
          },
          {
            name: 'Develop Business Intelligence Dashboard Builder',
            description: 'Create widgets for custom ledger reports and inventory analytics.',
            status: 'TODO',
            priority: 'MEDIUM',
            tenantId: tenant.id,
          },
        ],
      },
    },
  });
  console.log(`Project seeded: ${project.name}`);

  console.log('✅ Seeding complete.');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
