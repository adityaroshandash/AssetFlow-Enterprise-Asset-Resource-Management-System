# AssetFlow-Enterprise-Asset-Resource-Management-System
Hour 1: Foundation & Database Init

Backend Track: Stood up our local relational database instance (PostgreSQL) and executed our core schema DDL script. Built out clean, raw SQL queries via pg connection pools—completely bypassing heavy, lazy ORMs or BaaS shortcuts.
Frontend Track: Initialized our React (Vite) + TypeScript + ESLint workspace, established routing layouts, and integrated global Tailwind CSS templates.
Minute Detail Caught: Enforced strict UNIQUE constraints on asset tags and serial numbers right at the database layer to prevent late-stage data corruption.
📦 Git Commit: feat: init boilerplates, dbs config, and core relational schema definitions

Hour 2: Identity & Master Setup (Screen 1 & 3)

Backend Track: Built out /auth/signup and /auth/login using bcrypt and jsonwebtoken. Protected master endpoints with a custom checkRole(['Admin']) RBAC middleware.
Frontend Track: Assembled the secure LoginSignup.tsx and the OrganizationSetup.tsx 3-tab panel layout (Departments, Categories, Employee Directory).
Minute Detail Caught: Prevented privilege escalation. The signup backend strictly defaults roles to 'Employee' and ignores any role fields injected into the public registration payload. Role promotion can only happen via the Admin-locked Employee Directory panel.
📦 Git Commit: feat: implement RBAC authentication and admin master data management

Hour 3: Asset Directory & Live Allocations (Screen 4 & 5)

Backend Track: Implemented asset registration routines (auto-generating sequential asset tags like AF-0001). Coded the /allocations endpoint using explicit PostgreSQL transaction blocks (BEGIN/COMMIT) to ensure database state integrity during handoffs.
Frontend Track: Built out the searchable Asset Directory with live filters and constructed the Allocation assignment workflow interface.
Minute Detail Caught (The Allocation Lock): If an asset's status is already marked as Allocated, the backend automatically rejects new assignments with a 409 Conflict, returning the current holder's name. The frontend intercepts this to cleanly hide the overwrite action and dynamically renders a Transfer Request trigger instead.
📦 Git Commit: feat: build asset directory and transaction-safe allocation engine
