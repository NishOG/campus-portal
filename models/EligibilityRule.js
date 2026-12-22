const mongoose = require('mongoose');

const eligibilityRuleSchema = new mongoose.Schema(
  {
    drive: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobDrive',
      required: true,
      unique: true,
    },
    minCgpa: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
    },
    allowedBranches: {
      type: [{ type: String, trim: true }],
      default: [],
    },
    maxBacklogs: {
      type: Number,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Maximum backlogs must be an integer',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('EligibilityRule', eligibilityRuleSchema);