const mongoose = require('mongoose');

const interviewRoundSchema = new mongoose.Schema(
  {
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
      required: true,
    },
    roundNumber: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Round number must be an integer',
      },
    },
    roundName: {
      type: String,
      required: true,
      trim: true,
    },
    scheduledAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['scheduled', 'passed', 'failed', 'cancelled'],
      default: 'scheduled',
    },
    feedback: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

interviewRoundSchema.index({ application: 1, roundNumber: 1 }, { unique: true });

module.exports = mongoose.model('InterviewRound', interviewRoundSchema);