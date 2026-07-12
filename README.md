# AssetFlow: Enterprise Asset & Resource Management System

🚀 **Developed during the 6-Hour Odoo Hiring Hackathon** AssetFlow is a production-grade, centralized Enterprise Resource Planning (ERP) platform designed to track, allocate, and maintain physical assets and shared resources across organizations. Bypassing lazy BaaS shortcuts (like Firebase or Supabase), this system was engineered completely from scratch utilizing an explicit local relational database architecture, a type-safe frontend, and a transaction-safe backend validation engine.

---

## 🏗️ Architectural Core Principles

To stand out to the review board, our development was anchored by four strict engineering mandates:
1. **True Relational Integrity:** Enforced explicitly via raw SQL DDL schemas using PostgreSQL, native foreign key constraints (`ON DELETE CASCADE`), and custom transactional bounds. No unmapped arrays or static mock JSON fallbacks.
2. **Robust Input Validation:** Every business rule is validated directly at the database boundary layer to eliminate data contamination (e.g., resource overlap math executed directly at the SQL query level).
3. **Rigorous Type Safety:** Built using React (Vite) + TypeScript + ESLint, completely eliminating implicit `any` types and enforcing strict type casting interfaces across all data streams.
4. **Role-Based Workflows (RBAC):** Component-level protection synced with continuous API server-layer JWT/Session token verification enforcing dedicated actions for *Admin*, *Asset Manager*, *Department Head*, and *Employee*.

---

## 📊 6-Hour Sprint Track & Milestones Achieved

### 📈 Hours 1–2: Foundation, Schema DDL & Identity Setup
* **Backend Track:** Initialized a local PostgreSQL instance and executed our foundational schema. Established a raw SQL connection pool via `pg` to maximize throughput. Implemented explicit `UNIQUE` constraints on asset tags and serial numbers right at the database layer.
* **Frontend Track:** Initialized the React + Vite template workspace with global Tailwind CSS utilities. 
* **Core Flows Completed:** Designed a clean, secure Login/Signup entry workflow defaulting explicitly to `Employee` status. Developed the **Organization Setup** interface utilizing a uniform cell padding (`px-4 py-3`) layout and consistent section margins (`mb-6`) as per UI guidelines, giving Admins full control over Department creation and Category assignments.

### 📈 Hour 3: Asset Directory & Core Lifecycle State Machine
* **Backend Track:** Engineered an explicit state-machine database architecture managing asset conditions (`Available`, `Allocated`, `Under Maintenance`).
* **Frontend Track:** Implemented the full-screen **Asset Directory view**.
* **Core Flows Completed:** Built out transaction-safe logic for single-point asset generation. Added smart-rendering logic to the UI: if an asset is already assigned, the interface completely blocks late-stage duplicate allocation and dynamically exposes a `Transfer Request` mechanism instead.


### 📈 Hours 4-6: Full-Stack Integration, Validation & Scrum Testing
* **Integration Track:** Connected frontend modules with backend endpoints using a centralized Axios instance (`frontend/src/api/client.ts`) equipped with request interceptors to auto-inject session tokens.
* **Refinements Implemented:** Created a centralized error boundary component (`ErrorBanner.tsx`) to catch `400 Bad Request` or backend validation messages gracefully, transforming database boundary rejections into highly human-readable banners.
* **Quality Assurance Summary:** Successfully conducted a comprehensive Scrum validation cycle. The application officially **Passed with 20+ functional test cases covered, 0 Failures, and 0 Blocked workflows**, declaring the current milestone as feature-complete and ready for release.

---

## 🛠️ Tech Stack & Directory Structure

* **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Axios, ESLint
* **Backend:** Node.js, Express, Native PostgreSQL (`pg` Client Pool)
* **Database:** PostgreSQL (with explicit relational mapping, Foreign Keys, and Isolation layers)

```text
├── backend/
│   ├── src/
│   │   ├── config/          # PostgreSQL Client Pool initialization 
│   │   ├── controllers/     # Authentication, Asset & Booking controllers
│   │   └── middleware/      # Server-side JWT/Session verification layer
│   └── db/
│       └── schema.sql       # Strict DDL schema (Tables, explicit FK constraints)
├── frontend/
│   ├── src/
│   │   ├── api/             # Central client.ts instance and API services
│   │   ├── components/      # Reusable UI widgets (ErrorBanner.tsx, tables)
│   │   ├── types/           # Rigid TypeScript interfaces (auth.ts, organization.ts)
│   │   └── views/           # OrganizationSetup.tsx, ResourceBooking.tsx, AssetDirectory.tsx
│   ├── package.json
│   └── tsconfig.json
└── README.md
