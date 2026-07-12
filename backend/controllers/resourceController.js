const pool = require('../config/db');

async function listResources(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT id, name, type, created_at FROM resources ORDER BY name'
    );
    res.json({ resources: result.rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { listResources };
