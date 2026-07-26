# Enterprise AI-Powered Cloud ERP Suite

A production-grade, multi-tenant enterprise ERP platform designed to streamline corporate workflows (similar to SAP S/4HANA, Oracle NetSuite, and Microsoft Dynamics). Features built-in double-entry ledger bookkeeping, 3-way invoice matching, state-machine leave request registers, goods receipt stock updates, project taskboards with DAG dependency checks, custom BI dashboard widgets, and AI-driven forecasting engines.

---

## 🏗️ System Architecture

```
                                  +----------------------------------+
                                  |     Next.js 15 Web Frontend      |
                                  |     Zustand / Recharts / CSS     |
                                  +----------------+-----------------+
                                                   |
                                                   | REST / SSE / JWT
                                                   v
                                  +----------------------------------+
                                  |      NestJS 11 API Gateway       |
                                  |   RBAC Guard / Tenant Context    |
                                  +-------+------------------+-------+
                                          |                  |
                                          | Prisma Client    | fetch()
                                          v                  v
    +-------------------------------------+----+     +-------+-------+
    | PostgreSQL 17 Relational Database        |     | Python 3.13   |
    | (Chart of Accounts, Employees, Tasks)    |     | FastAPI ML    |
    +------------------------------------------+     | (Prophet)     |
                                                     +---------------+
```

---

## 📂 Monorepo Folder Directory

- `apps/web/` - Next.js 15 + React 19 Frontend Web Portal.
- `apps/api/` - NestJS 11 Monolith API Core Server.
- `apps/ml/` - Python 3.13 FastAPI Forecasting Service.
- `packages/database/` - Prisma Schema models, migrations, and seeding scripts.
- `packages/shared/` - Shared TypeScript typings and constants.
- `packages/ui/` - Shared React component library hooks.
- `docker-compose.yml` - Multi-service local launch composition orchestration.
- `kubernetes/` - Helm 3 deployment deployment blueprints.
- `terraform/` - Infrastructure as Code provisioning configurations for AWS.

---

## 🚀 Local Development Setup

### 1. Prerequisites
- **Node.js**: v24.0.0 or higher.
- **Python**: v3.13.0 or higher.
- **PostgreSQL**: Local database running on standard port `5432` with username `postgres` and password `root`.
- **npm**: Workspace-enabled package manager.

### 2. Install Workspace Dependencies
Run the installation script at the root directory of the project:
```bash
npm install --legacy-peer-deps
```

### 3. Generate Database Client & Seed Data
Generate Prisma client code, establish DB tables, and seed with default datasets (default Tenant, super-admin, accounts, warehouses, inventory):
```bash
# Push schema models to Postgres
npx prisma db push --schema=packages/database/prisma/schema.prisma

# Build Shared packages
npm run build --workspace=@enterprise/shared
npm run build --workspace=@enterprise/database

# Run seeder script
npm run seed --workspace=@enterprise/database
```

### 4. Running the Applications

#### Start NestJS API Backend (Port 5000)
```bash
npm run dev --workspace=api
```
*API docs will be served live at `http://localhost:5000/api-docs`.*

#### Start Python ML Forecasting API (Port 8000)
Navigate to the ML folder and run the FastAPI script:
```bash
cd apps/ml
pip install -r requirements.txt
python src/main.py
```
*ML endpoints `/predict/demand` and `/predict/revenue` will be live.*

#### Start Next.js Frontend App (Port 3000)
```bash
npm run dev --workspace=web
```
*Browse to `http://localhost:3000` to enter the ERP.*

---

## 🔐 Demo Credentials

Use the following seeded credentials at the login interface:
- **Username / Email**: `admin@amdox.com`
- **Password**: `Password123!`
- **Tenant Context**: Automatically targets `default-tenant-uuid` (Amdox Corp).

---

## ⚙️ Core Modular Features

- **Double-Entry Ledger Bookkeeping**: Validate balanced debit/credit lines on journals; fetch Trial Balances, Balance Sheets, and Profit & Loss reports dynamically.
- **Supply Chain 3-Way Match**: Automatically approve payable invoices if they match the quantity and price of Purchase Orders and Goods Receipts within a 2% discrepancy margin.
- **Leave state-machine**: Approve or reject leave request records.
- **DAG Checked Project Tasks**: Check task dependency trees inside projects using transitive graph traversal to block circular cycles.
- **AI Forecasting Engine**: Uses a Prophet time-series algorithm (with a TypeScript seasonal regression fallback) to forecast next-month revenue and stock depletion.
