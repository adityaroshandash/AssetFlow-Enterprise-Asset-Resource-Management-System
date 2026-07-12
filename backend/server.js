const express = require('express');
const cors = require('cors');
const pool = require('./config/db');
const { authenticate } = require('./middleware/auth');
const assetRoutes = require('./routes/assetRoutes');
const authRoutes = require('./routes/authRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const resourceRoutes = require('./routes/resourceRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', async (req, res) => {
  try {
    const dbCheck = await pool.query('SELECT NOW();');
    res.json({ status: 'healthy', databaseTime: dbCheck.rows[0].now });
  } catch (err) {
    res.status(500).json({ status: 'unhealthy', error: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/resources', resourceRoutes);

app.get('/api/organization/overview', authenticate, async (req, res) => {
  try {
    const [departmentResult, categoryResult, employeeResult] = await Promise.all([
      pool.query(`
        SELECT id, name, head_id AS "headId", parent_id AS "parentId", status
        FROM departments
        ORDER BY name
      `),
      pool.query(`
        SELECT id, name, warranty_period_months AS "warrantyPeriodMonths"
        FROM categories
        ORDER BY name
      `),
      pool.query(`
        SELECT id, name, email, role, status, department_id AS "departmentId"
        FROM users
        ORDER BY name
      `),
    ]);

    const currentUserResult = await pool.query(
      `SELECT id, name, email, role, department_id AS "departmentId" FROM users WHERE id = $1`,
      [req.user.id],
    );

    const currentUser = currentUserResult.rows[0] ?? {
      id: req.user.id,
      name: req.user.role,
      email: null,
      role: req.user.role,
      departmentId: null,
    };

    res.json({
      currentUser: {
        id: String(currentUser.id),
        name: currentUser.name,
        email: currentUser.email,
        role: currentUser.role,
        departmentId: currentUser.departmentId ?? undefined,
      },
      departments: departmentResult.rows.map((row) => ({
        id: row.id,
        name: row.name,
        headId: row.headId ?? undefined,
        parentId: row.parentId ?? undefined,
        status: row.status,
      })),
      categories: categoryResult.rows.map((row) => ({
        id: row.id,
        name: row.name,
        warrantyPeriodMonths: row.warrantyPeriodMonths ?? undefined,
      })),
      employees: employeeResult.rows.map((row) => ({
        id: String(row.id),
        name: row.name,
        email: row.email,
        departmentId: row.departmentId ?? undefined,
        role: row.role,
        status: row.status,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Unable to load organization overview.' });
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal server error.' });
});

async function bootstrapSchema() {
  const statements = [
    `CREATE EXTENSION IF NOT EXISTS btree_gist;`,
    `CREATE TABLE IF NOT EXISTS resources (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      head_id TEXT,
      parent_id TEXT,
      status TEXT NOT NULL DEFAULT 'Active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Employee',
      department_id TEXT,
      status TEXT NOT NULL DEFAULT 'Active'
    );`,
    `CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      warranty_period_months INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS assets (
      id SERIAL PRIMARY KEY,
      tag TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'Available',
      purchase_date DATE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS allocations (
      id SERIAL PRIMARY KEY,
      asset_id INT NOT NULL REFERENCES assets(id) ON DELETE RESTRICT,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      allocated_by INT REFERENCES users(id) ON DELETE SET NULL,
      allocated_at TIMESTAMP NOT NULL DEFAULT NOW(),
      returned_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE TABLE IF NOT EXISTS transfer_requests (
      id SERIAL PRIMARY KEY,
      asset_id INT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
      requested_by INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      requested_at TIMESTAMP NOT NULL DEFAULT NOW(),
      status VARCHAR(20) NOT NULL DEFAULT 'Pending'
    );`,
    `CREATE TABLE IF NOT EXISTS resource_bookings (
      id SERIAL PRIMARY KEY,
      resource_id INT NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
      employee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      start_time TIMESTAMPTZ NOT NULL,
      end_time TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT no_overlapping_booking EXCLUDE USING gist (
        resource_id WITH =,
        tstzrange(start_time, end_time) WITH &&
      )
    );`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS department_id TEXT;`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Active';`,
    `INSERT INTO departments (id, name, status)
      SELECT 'dept-finance', 'Finance', 'Active'
      WHERE NOT EXISTS (SELECT 1 FROM departments WHERE id = 'dept-finance');`,
    `INSERT INTO departments (id, name, status)
      SELECT 'dept-it', 'IT Operations', 'Active'
      WHERE NOT EXISTS (SELECT 1 FROM departments WHERE id = 'dept-it');`,
    `INSERT INTO departments (id, name, status)
      SELECT 'dept-hr', 'Human Resources', 'Active'
      WHERE NOT EXISTS (SELECT 1 FROM departments WHERE id = 'dept-hr');`,
    `CREATE INDEX IF NOT EXISTS idx_allocations_asset_status ON allocations(asset_id, returned_at);`,
    `CREATE INDEX IF NOT EXISTS idx_bookings_overlap ON resource_bookings(resource_id, start_time, end_time);`,
    `CREATE INDEX IF NOT EXISTS idx_transfer_requests_pending ON transfer_requests(asset_id, status);`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_transfer_requests_pending_unique ON transfer_requests(asset_id) WHERE status = 'Pending';`,
    `CREATE INDEX IF NOT EXISTS idx_assets_status ON assets(status);`,
  ];

  for (const statement of statements) {
    await pool.query(statement);
  }
}

async function start() {
  try {
    await bootstrapSchema();
    app.listen(PORT, () => console.log(`Backend spinning on port ${PORT}`));
  } catch (err) {
    console.error('Failed to bootstrap database schema.', err);
    process.exit(1);
  }
}

start();
