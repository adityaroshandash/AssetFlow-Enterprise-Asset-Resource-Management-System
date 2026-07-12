const pool = require('../config/db');

async function createBooking(req, res, next) {
  const client = await pool.connect();
  try {
    const { resource_id, start_time, end_time } = req.body;

    if (!resource_id || !start_time || !end_time) {
      return res.status(400).json({ error: 'resource_id, start_time and end_time are required.' });
    }

    // Never trust an employee_id from the client — derive it from the JWT.
    const startDate = new Date(start_time);
    const endDate = new Date(end_time);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return res.status(400).json({ error: 'Invalid dates provided.' });
    }
    if (startDate >= endDate) {
      return res.status(400).json({ error: 'Start must be before end.' });
    }

    // datetime-local is timezone-naive; convert to UTC ISO for storage.
    const startIso = startDate.toISOString();
    const endIso = endDate.toISOString();

    await client.query('BEGIN');

    // Serialize bookings per resource so two concurrent requests cannot both
    // pass the overlap check before either persists. The lock is released on
    // COMMIT/ROLLBACK. Using a namespaced text key avoids collisions with the
    // existing numeric advisory locks (e.g. 911001 for tag generation).
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtextextended('resource_booking', $1::text))",
      [String(resource_id)]
    );

    // Boundary: proposed_start < existing_end AND proposed_end > existing_start
    // catches partial overlap, full enclosure and inner overlap. Strict
    // inequalities leave touching intervals (end === start) allowed, matching
    // the half-open tstzrange in the EXCLUDE constraint.
    const conflict = await client.query(
      'SELECT COUNT(*) FROM resource_bookings WHERE resource_id = $1 AND $2 < end_time AND $3 > start_time',
      [resource_id, startIso, endIso]
    );
    if (parseInt(conflict.rows[0].count, 10) > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'This slot overlaps an existing booking.' });
    }

    const result = await client.query(
      'INSERT INTO resource_bookings (resource_id, employee_id, start_time, end_time) VALUES ($1, $2, $3, $4) RETURNING *',
      [resource_id, req.user.id, startIso, endIso]
    );

    await client.query('COMMIT');
    res.status(201).json({ booking: result.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    // Defense in depth: even if the advisory lock was somehow bypassed, the
    // EXCLUDE constraint rejects the overlapping insert with 23P01.
    if (err.code === '23P01') {
      return res.status(409).json({ error: 'This slot overlaps an existing booking.' });
    }
    // A FK violation means an unknown resource/employee id was supplied.
    if (err.code === '23503') {
      return res.status(400).json({ error: 'Unknown resource or employee.' });
    }
    next(err);
  } finally {
    client.release();
  }
}

async function listBookings(req, res, next) {
  try {
    const { resourceId } = req.params;
    const result = await pool.query(
      'SELECT id, resource_id, employee_id, start_time, end_time FROM resource_bookings WHERE resource_id = $1 ORDER BY start_time',
      [resourceId]
    );
    res.json({ bookings: result.rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { createBooking, listBookings };
