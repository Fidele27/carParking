const mongoose = require('mongoose');

const RATE_PER_HOUR = 500;

const paymentSchema = new mongoose.Schema(
  {
    parkingRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ParkingRecord',
      required: [true, 'Parking record reference is required'],
      unique: true,
    },
    amountPaid: {
      type: Number,
      required: [true, 'Amount paid is required'],
      min: [RATE_PER_HOUR, 'Minimum charge is 500 RWF'],
    },
    status: {
      type: String,
      enum: ['paid', 'pending'],
      default: 'paid',
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Payment', paymentSchema);