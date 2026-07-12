const express = require('express');
const pool = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

app.get('/api/health', async (req, res) => {
  try {
    const dbCheck = await pool.query('SELECT NOW();');
    res.json({ status: 'healthy', databaseTime: dbCheck.rows[0].now });
  } catch (err) {
    res.status(500).json({ status: 'unhealthy', error: err.message });
  }
});

app.listen(PORT, () => console.log(`Backend spinning on port ${PORT}`));