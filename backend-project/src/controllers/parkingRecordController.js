const ParkingRecord = require('../models/ParkingRecord');
const ParkingSlot = require('../models/ParkingSlot');
const Payment = require('../models/Payment');

const RATE_PER_HOUR = 500;

const calculateFee = (entryTime, exitTime) => {
  const diffMs = new Date(exitTime) - new Date(entryTime);
  const minutes = diffMs / (1000 * 60);
  const billableHours = Math.max(1, Math.ceil(minutes / 60));
  return billableHours * RATE_PER_HOUR;
};

// POST /api/parking-records
// FIFO: if no slot provided, auto-assign the oldest available slot for this user
const createRecord = async (req, res) => {
  try {
    const userId = req.user.id;
    let { car, parkingSlot, entryTime } = req.body;

    if (!car) return res.status(400).json({ message: 'Car is required' });

    // FIFO auto-assign: pick oldest available slot belonging to this user
    if (!parkingSlot) {
      const fifoSlot = await ParkingSlot.findOne({ user: userId, slotStatus: 'available' }).sort({ createdAt: 1 });
      if (!fifoSlot) return res.status(400).json({ message: 'No available parking slots' });
      parkingSlot = fifoSlot._id;
    }

    const slot = await ParkingSlot.findOne({ _id: parkingSlot, user: userId });
    if (!slot) return res.status(404).json({ message: 'Parking slot not found' });
    if (slot.slotStatus === 'occupied') return res.status(400).json({ message: 'This slot is already occupied' });

    // Block if this car is already actively parked (for this user)
    const activeRecord = await ParkingRecord.findOne({ user: userId, car, exitTime: null });
    if (activeRecord) return res.status(400).json({ message: 'This car is already parked' });

    await ParkingSlot.findByIdAndUpdate(parkingSlot, { slotStatus: 'occupied' });
    const record = await ParkingRecord.create({ user: userId, car, parkingSlot, entryTime: entryTime || new Date() });
    const populated = await record.populate(['car', 'parkingSlot']);
    res.status(201).json({ message: 'Parking record created successfully', record: populated });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// GET /api/parking-records — FIFO order (oldest entry first), scoped to user
const getAllRecords = async (req, res) => {
  try {
    const records = await ParkingRecord.find({ user: req.user.id })
      .populate('car')
      .populate('parkingSlot')
      .sort({ entryTime: 1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getRecordById = async (req, res) => {
  try {
    const record = await ParkingRecord.findOne({ _id: req.params.id, user: req.user.id })
      .populate('car').populate('parkingSlot');
    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json(record);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// PUT /api/parking-records/:id — mark exit only (no payment)
const updateRecord = async (req, res) => {
  try {
    const record = await ParkingRecord.findOne({ _id: req.params.id, user: req.user.id });
    if (!record) return res.status(404).json({ message: 'Record not found' });
    const { exitTime } = req.body;
    if (exitTime) {
      record.exitTime = exitTime;
      await record.save(); // triggers duration calculation
      await ParkingSlot.findByIdAndUpdate(record.parkingSlot, { slotStatus: 'available' });
    }
    const updated = await record.populate(['car', 'parkingSlot']);
    res.json({ message: 'Record updated successfully', record: updated });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// POST /api/parking-records/:id/pay-bill
// Atomically: set exit time → calculate duration → create payment → release slot
// Blocks double-payment at both DB level (unique index) and logic level
const payBill = async (req, res) => {
  try {
    const record = await ParkingRecord.findOne({ _id: req.params.id, user: req.user.id })
      .populate('car').populate('parkingSlot');
    if (!record) return res.status(404).json({ message: 'Record not found' });

    // Block double-payment
    const existing = await Payment.findOne({ parkingRecord: record._id });
    if (existing) return res.status(409).json({ message: 'Bill already paid for this session' });

    // Set exit time if not already set → triggers duration pre-save hook
    if (!record.exitTime) {
      record.exitTime = new Date();
      await record.save();
      // Release slot so it becomes available immediately
      await ParkingSlot.findByIdAndUpdate(record.parkingSlot, { slotStatus: 'available' });
    }

    const amountPaid = calculateFee(record.entryTime, record.exitTime);
    const payment = await Payment.create({
      parkingRecord: record._id,
      amountPaid,
      status: 'paid',
    });
    const populated = await payment.populate({
      path: 'parkingRecord',
      populate: [{ path: 'car' }, { path: 'parkingSlot' }],
    });

    res.status(201).json({
      message: 'Bill paid and slot released',
      payment: populated,
      amountPaid,
      durationMinutes: record.duration,
    });
  } catch (error) {
    // Unique index violation = already paid
    if (error.code === 11000) return res.status(409).json({ message: 'Bill already paid for this session' });
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const deleteRecord = async (req, res) => {
  try {
    const record = await ParkingRecord.findOne({ _id: req.params.id, user: req.user.id });
    if (!record) return res.status(404).json({ message: 'Record not found' });
    // Release slot if still occupied
    if (!record.exitTime) {
      await ParkingSlot.findByIdAndUpdate(record.parkingSlot, { slotStatus: 'available' });
    }
    await record.deleteOne();
    res.json({ message: 'Record deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { createRecord, getAllRecords, getRecordById, updateRecord, payBill, deleteRecord };
