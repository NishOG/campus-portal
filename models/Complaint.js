const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

const complaintSchema = new mongoose.Schema(
  {
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['plumbing', 'electrical', 'wifi', 'cleaning', 'other'],
      default: 'other',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['open', 'in-progress', 'resolved'],
      default: 'open',
    },
    resolutionNote: String,
    resolvedAt: Date,
  },
  { timestamps: true }
);

// Compound index for the Limit rule query (count open complaints per tenant)
// and for the role-scoped list endpoint.
complaintSchema.index({ tenant: 1, status: 1 });

// Data rule backstop: a resolved complaint must have a resolution note.
// Primary enforcement is in validateMiddleware.validateComplaintStatus —
// this hook protects against future endpoints forgetting the validator.
complaintSchema.pre('validate', function (next) {
  if (this.status === 'resolved' && !this.resolutionNote) {
    return next(new ApiError(400, 'resolutionNote is required when status is resolved'));
  }
  next();
});

// Keep resolvedAt consistent with status: set on resolve, clear on re-open.
complaintSchema.pre('save', function (next) {
  if (this.status === 'resolved' && !this.resolvedAt) {
    this.resolvedAt = new Date();
  }
  if (this.status !== 'resolved' && this.resolvedAt) {
    this.resolvedAt = undefined;
  }
  next();
});

module.exports = mongoose.model('Complaint', complaintSchema);