const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const rentPaymentSchema = new mongoose.Schema(
  {
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
    },
    month: {
      type: String,
      required: true,
      trim: true,
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'month must be in YYYY-MM format'],
    },
    amount: {
      type: Number,
      required: true,
      validate: {
        validator: (v) => v > 0,
        message: 'amount must be greater than 0',
      },
    },
    dueDate: { type: Date, required: true },
    paidDate: Date,
    status: {
      type: String,
      enum: ['pending', 'paid', 'overdue'],
      default: 'pending',
    },
    markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// A tenant cannot be charged twice for the same month.
rentPaymentSchema.index({ tenant: 1, month: 1 }, { unique: true });

// Invariant backstop: a paid record must carry the payment date and who marked it.
rentPaymentSchema.pre('validate', function (next) {
  if (this.status === 'paid') {
    if (!this.paidDate) {
      return next(new ApiError(400, 'paidDate is required when status is paid'));
    }
    if (!this.markedBy) {
      return next(new ApiError(400, 'markedBy is required when status is paid'));
    }
  }
  next();
});

module.exports = mongoose.model('RentPayment', rentPaymentSchema);