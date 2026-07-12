const { Pool } = require('pg');

const connectionConfig = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'myuser',
      password: process.env.DB_PASSWORD || 'your_strong_password',
      database: process.env.DB_NAME || 'mydb',
      port: process.env.DB_PORT || 5432,
    };

const pool = new Pool({
  ...connectionConfig,
});

module.exports = pool;