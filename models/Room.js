const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    roomNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    floor: Number,
    capacity: { type: Number, required: true, min: 1 },
    monthlyRent: { type: Number, required: true, min: 0 },
    isOccupied: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Room', roomSchema);