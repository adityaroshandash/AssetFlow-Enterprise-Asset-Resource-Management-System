const pool = require('../config/db');

const ASSET_STATUS = Object.freeze({
  Available: 'Available',
  Allocated: 'Allocated',
  UnderMaintenance: 'Under Maintenance',
});

// Fixed keys for pg_advisory_xact_lock — scope locks to a specific concern
// so unrelated operations (tag generation vs transfer requests) don't block each other.
const ADVISORY_LOCK = Object.freeze({
  ASSET_TAG_GENERATION: 911001,
});

const mapAssetRow = (row) => ({
  id: row.id,
  tag: row.tag,
  name: row.name,
  categoryId: row.category_id,
  categoryName: row.category_name,
  status: row.status,
  purchaseDate: row.purchase_date,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

async function getAssets(req, res, next) {
  try {
    const { status } = req.query;
    let query = `
      SELECT a.id, a.tag, a.name, a.category_id, c.name AS category_name, a.status, a.purchase_date, a.created_at, a.updated_at
      FROM assets a
      LEFT JOIN categories c ON c.id = a.category_id
    `;
    const params = [];
    if (status && status !== 'All') {
      query += ' WHERE a.status = $1';
      params.push(status);
    }
    query += ' ORDER BY a.created_at DESC';

    const result = await pool.query(query, params);
    const assets = result.rows.map(mapAssetRow);
    res.json({ assets });
  } catch (err) {
    next(err);
  }
}

async function createAsset(req, res, next) {
  const client = await pool.connect();
  try {
    const { name, categoryId, purchaseDate } = req.body;

    if (!name || !categoryId) {
      return res.status(400).json({ error: 'Name and categoryId are required.' });
    }

    await client.query('BEGIN');

    // Serialize tag generation across concurrent requests. The lock is
    // transaction-scoped and released automatically on COMMIT/ROLLBACK,
    // so only one request at a time can compute+reserve the next tag number.
    await client.query('SELECT pg_advisory_xact_lock($1)', [ADVISORY_LOCK.ASSET_TAG_GENERATION]);

    const maxResult = await client.query(
      'SELECT MAX(CAST(SUBSTRING(tag FROM 4) AS INTEGER)) AS max_num FROM assets'
    );
    const nextNum = (maxResult.rows[0].max_num || 0) + 1;
    const tag = `AF-${String(nextNum).padStart(4, '0')}`;

    const result = await client.query(
      'INSERT INTO assets (tag, name, category_id, status, purchase_date) VALUES ($1, $2, $3, $4, $5) RETURNING id, tag, name, category_id, status, purchase_date, created_at, updated_at',
      [tag, name, categoryId, ASSET_STATUS.Available, purchaseDate || null]
    );

    await client.query('COMMIT');
    res.status(201).json({ asset: mapAssetRow(result.rows[0]) });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    // Defense in depth: if a DB-level UNIQUE constraint exists on tag,
    // surface a clean 409 instead of a generic 500 on the rare conflict.
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Tag collision, please retry.' });
    }
    next(err);
  } finally {
    client.release();
  }
}

async function allocateAsset(req, res, next) {
  const client = await pool.connect();
  try {
    const assetId = req.params.id;
    const userId = req.body.userId;

    if (!userId) {
      return res.status(400).json({ error: 'userId is required for allocation.' });
    }

    await client.query('BEGIN');

    const assetResult = await client.query('SELECT id, status, name FROM assets WHERE id = $1 FOR UPDATE', [assetId]);
    if (assetResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Asset not found.' });
    }

    const asset = assetResult.rows[0];
    if (asset.status !== ASSET_STATUS.Available) {
      const holderResult = await client.query(
        'SELECT u.id, u.name FROM allocations al JOIN users u ON u.id = al.user_id WHERE al.asset_id = $1 AND al.returned_at IS NULL ORDER BY al.allocated_at DESC LIMIT 1',
        [assetId]
      );
      await client.query('ROLLBACK');

      const currentHolder = holderResult.rows[0] || null;
      return res.status(409).json({
        error: 'Asset Blocked',
        currentHolder,
      });
    }

    await client.query('UPDATE assets SET status = $1, updated_at = NOW() WHERE id = $2', [ASSET_STATUS.Allocated, assetId]);
    await client.query(
      'INSERT INTO allocations (asset_id, user_id, allocated_by, allocated_at) VALUES ($1, $2, $3, NOW())',
      [assetId, userId, req.user.id]
    );

    await client.query('COMMIT');
    res.status(200).json({ message: 'Asset allocated successfully.', assetId, userId });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
}

async function requestTransfer(req, res, next) {
  const client = await pool.connect();
  try {
    const assetId = req.params.id;

    await client.query('BEGIN');

    // Lock the asset row so a concurrent transfer request or allocation
    // change can't interleave between the status check and the insert below.
    const assetResult = await client.query('SELECT id, status, name FROM assets WHERE id = $1 FOR UPDATE', [assetId]);
    if (assetResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Asset not found.' });
    }

    const asset = assetResult.rows[0];
    if (asset.status === ASSET_STATUS.Available) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Asset is available and does not require transfer.' });
    }

    const existingRequest = await client.query(
      'SELECT id FROM transfer_requests WHERE asset_id = $1 AND status = \'Pending\' FOR UPDATE',
      [assetId]
    );
    if (existingRequest.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'A pending transfer request already exists for this asset.' });
    }

    await client.query(
      'INSERT INTO transfer_requests (asset_id, requested_by, requested_at, status) VALUES ($1, $2, NOW(), \'Pending\')',
      [assetId, req.user.id]
    );

    await client.query('COMMIT');
    res.status(201).json({ message: 'Transfer request created.', assetId });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    // Defense in depth: relies on a partial unique index, e.g.
    // UNIQUE (asset_id) WHERE status = 'Pending', if one exists in the schema.
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A pending transfer request already exists for this asset.' });
    }
    next(err);
  } finally {
    client.release();
  }
}

module.exports = {
  getAssets,
  createAsset,
  allocateAsset,
  requestTransfer,
  ASSET_STATUS,
};