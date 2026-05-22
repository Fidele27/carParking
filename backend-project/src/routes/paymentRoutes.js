const express = require('express');
const router = express.Router();
const {
  createPayment,
  getAllPayments,
  getPaymentById,
  updatePayment,
  deletePayment,
  getDailyReport,
  calculatePreview,
} = require('../controllers/paymentController');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

// Special routes first (before /:id)
router.get('/reports/daily', getDailyReport);
router.get('/calculate', calculatePreview);

// CRUD
router.route('/').post(createPayment).get(getAllPayments);
router.route('/:id').get(getPaymentById).put(updatePayment).delete(deletePayment);

module.exports = router;
