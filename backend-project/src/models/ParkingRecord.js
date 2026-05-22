const mongoose = require('mongoose');

const parkingRecordSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    car: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Car',
      required: [true, 'Car reference is required'],
    },
    parkingSlot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ParkingSlot',
      required: [true, 'Parking slot reference is required'],
    },
    entryTime: {
      type: Date,
      required: [true, 'Entry time is required'],
      default: Date.now,
    },
    exitTime: {
      type: Date,
      default: null,
    },
    duration: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Auto-calculate duration in minutes when exitTime is set
parkingRecordSchema.pre('save', function (next) {
  if (this.exitTime && this.entryTime) {
    const diffMs = new Date(this.exitTime) - new Date(this.entryTime);
    this.duration = Math.max(1, Math.round(diffMs / (1000 * 60)));
  }
  next();
});

module.exports = mongoose.model('ParkingRecord', parkingRecordSchema);