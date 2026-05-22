const express = require('express');
const router = express.Router();
const {
  createRecord,
  getAllRecords,
  getRecordById,
  updateRecord,
  payBill,
  deleteRecord,
} = require('../controllers/parkingRecordController');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

router.route('/').post(createRecord).get(getAllRecords);
router.route('/:id').get(getRecordById).put(updateRecord).delete(deleteRecord);
router.post('/:id/pay-bill', payBill);

module.exports = router;
