const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { authenticate, checkRole } = require('../middleware/auth');

const BOOKING_ROLES = ['Employee', 'Department Head', 'Asset Manager', 'Admin'];

router.post('/', authenticate, checkRole(BOOKING_ROLES), bookingController.createBooking);
router.get('/resource/:resourceId', authenticate, bookingController.listBookings);

module.exports = router;
