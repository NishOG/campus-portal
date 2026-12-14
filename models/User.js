const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Invalid email format'],
    },
    password: { type: String, required: true, minlength: 6, select: false },
    role: {
      type: String,
      enum: ['owner', 'tenant'],
      default: 'tenant',
    },
    phone: { type: String, trim: true },
  },
  { timestamps: true }
);

// Hash on first save and on any save where the password is modified.
// The isModified guard prevents re-hashing the hash when the document is
// saved for another reason (e.g., updating phone).
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compare plain-text password to stored hash.
// Returns false instead of throwing if the document was loaded without
// .select('+password') — the caller must opt in to receive the hash.
userSchema.methods.matchPassword = async function (entered) {
  if (!entered || !this.password) return false;
  return bcrypt.compare(entered, this.password);
};

// Last-line defense: strip password and __v from any JSON serialization.
// Even if a controller forgets to whitelist fields, the hash never leaves
// the API.
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);