const mongoose = require('mongoose');

const idProofSchema = new mongoose.Schema(
  {
    fileName: String,
    mimeType: String,
    size: Number,
    storedPath: String,
  },
  { _id: false }
);

const tenantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: { type: String, required: true, trim: true },
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room' },
    rentAmount: { type: Number, required: true, min: 0 },
    securityDeposit: { type: Number, default: 0 },
    joinDate: { type: Date, default: Date.now },
    emergencyContact: String,
    idProof: { type: idProofSchema, select: false },
    status: {
      type: String,
      enum: ['active', 'notice', 'vacated'],
      default: 'active',
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Email is unique among active tenants only. Soft-deleted tenants are
// excluded from the constraint, so a former tenant can be re-added.
tenantSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);

// Supports the capacity Limit rule query (room + status + isDeleted)
// and the tenant list endpoint filters.
tenantSchema.index({ room: 1, status: 1, isDeleted: 1 });

module.exports = mongoose.model('Tenant', tenantSchema);