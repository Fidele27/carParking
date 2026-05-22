const Payment = require('../models/Payment');
const ParkingRecord = require('../models/ParkingRecord');

const RATE_PER_HOUR = 500;

const calculateFee = (entryTime, exitTime) => {
  const diffMs = new Date(exitTime) - new Date(entryTime);
  const minutes = diffMs / (1000 * 60);
  const billableHours = Math.max(1, Math.ceil(minutes / 60));
  return billableHours * RATE_PER_HOUR;
};

// POST /api/payments — manual payment for an already-exited session
const createPayment = async (req, res) => {
  try {
    const { parkingRecord: recordId } = req.body;
    if (!recordId) return res.status(400).json({ message: 'Parking record is required' });
    const record = await ParkingRecord.findOne({ _id: recordId, user: req.user.id })
      .populate('car').populate('parkingSlot');
    if (!record) return res.status(404).json({ message: 'Parking record not found' });
    if (!record.exitTime) return res.status(400).json({ message: 'Car has not exited yet' });
    const existing = await Payment.findOne({ parkingRecord: recordId });
    if (existing) return res.status(409).json({ message: 'Payment already exists for this session' });
    const amountPaid = calculateFee(record.entryTime, record.exitTime);
    const payment = await Payment.create({ parkingRecord: recordId, amountPaid, status: 'paid' });
    const populated = await payment.populate({
      path: 'parkingRecord',
      populate: [{ path: 'car' }, { path: 'parkingSlot' }],
    });
    res.status(201).json({ message: 'Payment created successfully', payment: populated });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'Payment already exists for this session' });
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// GET /api/payments — only this user's payments
const getAllPayments = async (req, res) => {
  try {
    const userRecordIds = await ParkingRecord.find({ user: req.user.id }).distinct('_id');
    const payments = await Payment.find({ parkingRecord: { $in: userRecordIds } })
      .populate({ path: 'parkingRecord', populate: [{ path: 'car' }, { path: 'parkingSlot' }] })
      .sort({ createdAt: -1 });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getPaymentById = async (req, res) => {
  try {
    const userRecordIds = await ParkingRecord.find({ user: req.user.id }).distinct('_id');
    const payment = await Payment.findOne({ _id: req.params.id, parkingRecord: { $in: userRecordIds } })
      .populate({ path: 'parkingRecord', populate: [{ path: 'car' }, { path: 'parkingSlot' }] });
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    res.json(payment);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updatePayment = async (req, res) => {
  try {
    const userRecordIds = await ParkingRecord.find({ user: req.user.id }).distinct('_id');
    const payment = await Payment.findOneAndUpdate(
      { _id: req.params.id, parkingRecord: { $in: userRecordIds } },
      { paymentDate: req.body.paymentDate },
      { new: true, runValidators: true }
    ).populate({ path: 'parkingRecord', populate: [{ path: 'car' }, { path: 'parkingSlot' }] });
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    res.json({ message: 'Payment updated successfully', payment });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const deletePayment = async (req, res) => {
  try {
    const userRecordIds = await ParkingRecord.find({ user: req.user.id }).distinct('_id');
    const payment = await Payment.findOneAndDelete({ _id: req.params.id, parkingRecord: { $in: userRecordIds } });
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    res.json({ message: 'Payment deleted successfully', payment });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// GET /api/payments/reports/daily — scoped to this user, defaults to today
const getDailyReport = async (req, res) => {
  try {
    const { date } = req.query;
    const targetDate = date ? new Date(date) : new Date();
    const startOfDay = new Date(targetDate); startOfDay.setHours(0, 0, 0, 0);
    const endOfDay   = new Date(targetDate); endOfDay.setHours(23, 59, 59, 999);
    const userRecordIds = await ParkingRecord.find({ user: req.user.id }).distinct('_id');
    const payments = await Payment.find({
      parkingRecord: { $in: userRecordIds },
      paymentDate: { $gte: startOfDay, $lte: endOfDay },
    }).populate({ path: 'parkingRecord', populate: [{ path: 'car' }, { path: 'parkingSlot' }] });
    const totalAmount = payments.reduce((sum, p) => sum + p.amountPaid, 0);
    res.json({ date: startOfDay.toISOString().split('T')[0], payments, totalAmount, count: payments.length, ratePerHour: RATE_PER_HOUR });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const calculatePreview = async (req, res) => {
  try {
    const { recordId } = req.query;
    if (!recordId) return res.status(400).json({ message: 'recordId is required' });
    const record = await ParkingRecord.findOne({ _id: recordId, user: req.user.id });
    if (!record) return res.status(404).json({ message: 'Record not found' });
    const exitTime = record.exitTime || new Date();
    const diffMs = new Date(exitTime) - new Date(record.entryTime);
    const minutes = Math.round(diffMs / (1000 * 60));
    const billableHours = Math.max(1, Math.ceil(minutes / 60));
    const fee = billableHours * RATE_PER_HOUR;
    res.json({ durationMinutes: minutes, billableHours, fee, ratePerHour: RATE_PER_HOUR });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { createPayment, getAllPayments, getPaymentById, updatePayment, deletePayment, getDailyReport, calculatePreview };
