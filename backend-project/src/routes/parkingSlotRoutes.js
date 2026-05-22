const express = require('express');
const router = express.Router();
const {
  createSlot,
  createBulkSlots,
  getAllSlots,
  getSlotById,
  updateSlot,
  deleteSlot,
} = require('../controllers/parkingSlotController');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

// Bulk create must come before /:id
router.post('/bulk', createBulkSlots);

router.route('/').get(getAllSlots).post(createSlot);
router.route('/:id').get(getSlotById).put(updateSlot).delete(deleteSlot);

module.exports = router;
