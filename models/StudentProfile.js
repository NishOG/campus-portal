const mongoose = require('mongoose');

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    branch: { type: String, required: true, trim: true },
    cgpa: { type: Number, required: true, min: 0, max: 10 },
    graduationYear: {
      type: Number,
      required: true,
      min: 2000,
      max: 2200,
      validate: {
        validator: Number.isInteger,
        message: 'Graduation year must be an integer',
      },
    },
    backlogs: {
      type: Number,
      min: 0,
      default: 0,
      validate: { validator: Number.isInteger, message: 'Backlogs must be an integer' },
    },
    resumePath: { type: String, default: null },
    resumeUploadedAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.StudentProfile ||
  mongoose.model('StudentProfile', studentProfileSchema);
