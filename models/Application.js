const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    drive: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobDrive',
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'StudentProfile',
      required: true,
    },
    status: {
      type: String,
      enum: ['applied', 'shortlisted', 'rejected', 'withdrawn'],
      default: 'applied',
      index: true,
    },
    appliedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

applicationSchema.index({ drive: 1, student: 1 }, { unique: true });
applicationSchema.index({ drive: 1, status: 1 });

module.exports =
  mongoose.models.Application || mongoose.model('Application', applicationSchema);
