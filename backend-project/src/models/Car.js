const mongoose = require('mongoose');

const PLATE_REGEX = /^[A-Z]{3}\s?\d{3}\s?[A-Z]$/;
const PHONE_REGEX = /^(\+?250)?(07[2-9]\d{7})$/;
const NAME_REGEX = /^[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF' -]{2,60}$/;

const carSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    plateNumber: {
      type: String,
      required: [true, 'Plate number is required'],
      trim: true,
      uppercase: true,
      validate: {
        validator: (v) => PLATE_REGEX.test(v.replace(/\s/g, '').replace(/^([A-Z]{3})(\d{3})([A-Z])$/, '$1 $2 $3').replace(/\s/g, '')),
        message: 'Invalid plate number. Format: ABC 123 D',
      },
    },
    driverName: {
      type: String,
      required: [true, 'Driver name is required'],
      trim: true,
      validate: {
        validator: (v) => NAME_REGEX.test(v),
        message: 'Driver name must be 2-60 characters',
      },
    },
    phoneNumber: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      validate: {
        validator: (v) => PHONE_REGEX.test(v.replace(/\s/g, '')),
        message: 'Invalid phone number. Format: 07XXXXXXXX or +2507XXXXXXXX',
      },
    },
    carType: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

// Plate and phone unique per user
carSchema.index({ user: 1, plateNumber: 1 }, { unique: true });
carSchema.index({ user: 1, phoneNumber: 1 }, { unique: true });

module.exports = mongoose.model('Car', carSchema);