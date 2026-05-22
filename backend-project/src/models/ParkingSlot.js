const mongoose = require('mongoose');

const SLOT_CODE_REGEX = /^[A-Z]\d{1,3}$/;

const parkingSlotSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    slotNumber: {
      type: String,
      required: [true, 'Slot number is required'],
      trim: true,
      uppercase: true,
      validate: {
        validator: (v) => SLOT_CODE_REGEX.test(v.replace(/\s/g, '').toUpperCase()),
        message: 'Invalid slot code. Format: letter + 1-3 digits (e.g. A1, B12, D122)',
      },
    },
    slotStatus: {
      type: String,
      enum: ['available', 'occupied'],
      default: 'available',
    },
  },
  { timestamps: true }
);

// Slot number unique per user
parkingSlotSchema.index({ user: 1, slotNumber: 1 }, { unique: true });

module.exports = mongoose.model('ParkingSlot', parkingSlotSchema);