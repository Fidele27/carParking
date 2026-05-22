const express = require('express');
const router = express.Router();
const { createCar, getAllCars, getCarById, updateCar, deleteCar } = require('../controllers/carController');
const { protect } = require('../middlewares/authMiddleware');

// All routes are protected
router.use(protect);

router.route('/')
  .post(createCar)
  .get(getAllCars);

router.route('/:id')
  .get(getCarById)
  .put(updateCar)
  .delete(deleteCar);

module.exports = router;
