const ParkingSlot = require('../models/ParkingSlot');

const SLOT_REGEX_SINGLE = /^[A-Z]\d{1,3}$/;

// POST /api/parking-slots
const createSlot = async (req, res) => {
  try {
    const { slotNumber } = req.body;

    // 1. Required check
    if (!slotNumber || !slotNumber.trim())
      return res.status(400).json({ message: 'Slot number is required.' });

    const normalized = slotNumber.trim().toUpperCase();

    // 2. Format check before hitting DB
    if (!SLOT_REGEX_SINGLE.test(normalized))
      return res.status(400).json({
        message: `"${normalized}" is not a valid slot code. Use 1 letter + 1–3 digits, e.g. A1, B12, C100.`,
      });

    // 3. Duplicate check (scoped to this user)
    const exists = await ParkingSlot.findOne({ user: req.user.id, slotNumber: normalized });
    if (exists)
      return res.status(409).json({ message: `Slot "${normalized}" already exists. Choose a different slot number.` });

    // 4. Create
    const slot = await ParkingSlot.create({ user: req.user.id, slotNumber: normalized, slotStatus: 'available' });
    res.status(201).json({ message: `Slot ${normalized} created successfully.`, slot });

  } catch (error) {
    if (error.name === 'ValidationError') {
      const msg = Object.values(error.errors).map(e => e.message).join('. ');
      return res.status(400).json({ message: msg });
    }
    if (error.code === 11000)
      return res.status(409).json({ message: 'This slot number already exists. Choose a different one.' });
    res.status(500).json({ message: 'Could not create slot. Please try again.' });
  }
};

// POST /api/parking-slots/bulk
const SLOT_REGEX = /^[A-Z]\d{1,3}$/;

const createBulkSlots = async (req, res) => {
  try {
    const { slots } = req.body;
    if (!slots || !Array.isArray(slots) || slots.length === 0)
      return res.status(400).json({ message: 'slots must be a non-empty array' });

    const normalized = [...new Set(slots.map(s => String(s).trim().toUpperCase()))];

    // Validate format before hitting DB
    const invalid = normalized.filter(s => !SLOT_REGEX.test(s));
    if (invalid.length > 0)
      return res.status(400).json({
        message: `Invalid slot format: ${invalid.join(', ')}. Use letter + 1-3 digits (e.g. A1, B12).`,
      });

    const existing = await ParkingSlot.find({ user: req.user.id, slotNumber: { $in: normalized } }).select('slotNumber');
    const existingSet = new Set(existing.map(s => s.slotNumber));
    const toCreate = normalized.filter(s => !existingSet.has(s));
    const skipped  = normalized.filter(s =>  existingSet.has(s));

    if (toCreate.length === 0)
      return res.status(409).json({ message: 'All provided slots already exist', skipped, created: [] });

    const docs = toCreate.map(slotNumber => ({ user: req.user.id, slotNumber, slotStatus: 'available' }));
    const created = await ParkingSlot.insertMany(docs, { ordered: false });
    res.status(201).json({
      message: `${created.length} slot(s) created`,
      created: created.map(s => s.slotNumber),
      skipped,
    });
  } catch (error) {
    // BulkWriteError — partial success
    if (error.name === 'MongoBulkWriteError' || error.code === 11000) {
      const inserted = error.result?.insertedCount || 0;
      return res.status(207).json({
        message: `${inserted} slot(s) created. Some were skipped (duplicates or invalid).`,
        created: [],
        skipped: [],
      });
    }
    res.status(500).json({ message: 'Could not create slots. Please try again.' });
  }
};

// GET /api/parking-slots — FIFO: oldest created first (for slot assignment)
const getAllSlots = async (req, res) => {
  try {
    const slots = await ParkingSlot.find({ user: req.user.id }).sort({ createdAt: 1 });
    res.json(slots);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const getSlotById = async (req, res) => {
  try {
    const slot = await ParkingSlot.findOne({ _id: req.params.id, user: req.user.id });
    if (!slot) return res.status(404).json({ message: 'Slot not found' });
    res.json(slot);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const updateSlot = async (req, res) => {
  try {
    const { slotNumber } = req.body;
    if (!slotNumber) return res.status(400).json({ message: 'Slot number is required' });
    const normalized = slotNumber.trim().toUpperCase();
    if (await ParkingSlot.findOne({ user: req.user.id, slotNumber: normalized, _id: { $ne: req.params.id } }))
      return res.status(409).json({ message: `Slot "${normalized}" already exists` });
    const slot = await ParkingSlot.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { slotNumber: normalized },
      { new: true, runValidators: true }
    );
    if (!slot) return res.status(404).json({ message: 'Slot not found' });
    res.json({ message: 'Slot updated successfully', slot });
  } catch (error) {
    if (error.name === 'ValidationError')
      return res.status(400).json({ message: Object.values(error.errors).map(e => e.message).join('. ') });
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

const deleteSlot = async (req, res) => {
  try {
    const slot = await ParkingSlot.findOne({ _id: req.params.id, user: req.user.id });
    if (!slot) return res.status(404).json({ message: 'Slot not found' });
    if (slot.slotStatus === 'occupied')
      return res.status(400).json({ message: 'Cannot delete an occupied slot' });
    await slot.deleteOne();
    res.json({ message: 'Slot deleted successfully', slot });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { createSlot, createBulkSlots, getAllSlots, getSlotById, updateSlot, deleteSlot };
