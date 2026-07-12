const express = require('express');
const router = express.Router();
const assetController = require('../controllers/assetController');
const { authenticate, requireAuth, checkRole } = require('../middleware/auth');

router.use(authenticate);

router.get('/', requireAuth, assetController.getAssets);

router.post('/', requireAuth, checkRole(['Asset Manager']), assetController.createAsset);

router.post('/:id/allocate', requireAuth, checkRole(['Asset Manager']), assetController.allocateAsset);

router.post('/:id/transfer-request', requireAuth, checkRole(['Employee', 'Department Head']), assetController.requestTransfer);

module.exports = router;
