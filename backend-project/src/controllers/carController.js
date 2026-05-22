const Car = require('../models/Car');

const normalizePlate = (plate) => {
  const clean = plate.toUpperCase().replace(/\s/g, '');
  return clean.replace(/^([A-Z]{3})(\d{3})([A-Z])$/, '$1 $2 $3');
};

const normalizePhone = (phone) => {
  const clean = phone.replace(/\s/g, '');
  if (clean.startsWith('+250')) return '0' + clean.slice(4);
  if (clean.startsWith('250')) return '0' + clean.slice(3);
  return clean;
};

const isValidPlate = (plate) => /^[A-Z]{3}\d{3}[A-Z]$/.test(plate.replace(/\s/g, '').toUpperCase());
const isValidPhone = (phone) => /^(\+?250)?(07[2-9]\d{7})$/.test(phone.replace(/\s/g, ''));
const isValidName  = (name)  => /^[A-Za-z\u00C0-\u00FF' -]{2,60}$/.test(name);

// POST /api/cars
const createCar = async (req, res) => {
  try {
    const { plateNumber, driverName, phoneNumber, carType } = req.body;
    if (!plateNumber || !driverName || !phoneNumber)
      return res.status(400).json({ message: 'Plate number, driver name and phone number are required.' });
    if (!isValidPlate(plateNumber))
      return res.status(400).json({ message: 'Invalid plate number. Format: ABC 123 D' });
    if (!isValidName(driverName.trim()))
      return res.status(400).json({ message: 'Driver name must be 2-60 characters' });
    if (!isValidPhone(phoneNumber))
      return res.status(400).json({ message: 'Invalid phone number. Format: 078/072/073......' });

    const plate = normalizePlate(plateNumber);
    const phone = normalizePhone(phoneNumber);
    const userId = req.user.id;

    if (await Car.findOne({ user: userId, plateNumber: plate }))
      return res.status(409).json({ message: `Plate "${plate}" is already registered.` });
    if (await Car.findOne({ user: userId, phoneNumber: phone }))
      return res.status(409).json({ message: `Phone "${phone}" is already registered to another car.` });

    const car = await Car.create({
      user: userId,
      plateNumber: plate,
      driverName: driverName.trim(),
      phoneNumber: phone,
      carType: carType ? carType.trim() : '',
    });
    res.status(201).json({ message: 'Car registered successfully', car });
  } catch (error) {
    if (error.name === 'ValidationError')
      return res.status(400).json({ message: Object.values(error.errors).map(e => e.message).join('. ') });
    res.status(500).json({ message: 'Could not register car. Please try again.' });
  }
};

// GET /api/cars   only this user's cars
const getAllCars = async (req, res) => {
  try {
    const cars = await Car.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(cars);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getCarById = async (req, res) => {
  try {
    const car = await Car.findOne({ _id: req.params.id, user: req.user.id });
    if (!car) return res.status(404).json({ message: 'Car not found' });
    res.json(car);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updateCar = async (req, res) => {
  try {
    const { plateNumber, driverName, phoneNumber, carType } = req.body;
    const updates = {};
    const userId = req.user.id;

    if (plateNumber !== undefined) {
      if (!isValidPlate(plateNumber)) return res.status(400).json({ message: 'Invalid plate number' });
      const plate = normalizePlate(plateNumber);
      if (await Car.findOne({ user: userId, plateNumber: plate, _id: { $ne: req.params.id } }))
        return res.status(409).json({ message: `Plate "${plate}" already registered` });
      updates.plateNumber = plate;
    }
    if (driverName !== undefined) {
      if (!isValidName(driverName.trim())) return res.status(400).json({ message: 'Invalid driver name' });
      updates.driverName = driverName.trim();
    }
    if (phoneNumber !== undefined) {
      if (!isValidPhone(phoneNumber)) return res.status(400).json({ message: 'Invalid phone number' });
      const phone = normalizePhone(phoneNumber);
      if (await Car.findOne({ user: userId, phoneNumber: phone, _id: { $ne: req.params.id } }))
        return res.status(409).json({ message: `Phone "${phone}" already registered` });
      updates.phoneNumber = phone;
    }
    if (carType !== undefined) {
      updates.carType = carType.trim();
    }
    if (Object.keys(updates).length === 0)
      return res.status(400).json({ message: 'No valid fields to update' });

    const car = await Car.findOneAndUpdate({ _id: req.params.id, user: userId }, updates, { new: true, runValidators: true });
    if (!car) return res.status(404).json({ message: 'Car not found' });
    res.json({ message: 'Car updated successfully', car });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const deleteCar = async (req, res) => {
  try {
    const car = await Car.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!car) return res.status(404).json({ message: 'Car not found' });
    res.json({ message: 'Car deleted successfully', car });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { createCar, getAllCars, getCarById, updateCar, deleteCar };