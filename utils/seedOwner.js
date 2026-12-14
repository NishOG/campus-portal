require('dotenv').config();
const connectDB = require('../config/db');
const User = require('../models/User');

const seedOwner = async () => {
  const { OWNER_EMAIL, OWNER_PASSWORD, OWNER_NAME } = process.env;

  if (!OWNER_EMAIL || !OWNER_PASSWORD) {
    console.error('OWNER_EMAIL and OWNER_PASSWORD must be set in .env');
    process.exit(1);
  }

  await connectDB();

  const owner = await User.findOne({ email: OWNER_EMAIL.toLowerCase() });

  if (!owner) {
    await User.create({
      name: OWNER_NAME,
      email: OWNER_EMAIL,
      password: OWNER_PASSWORD, // hashed by User pre('save') hook
      role: 'owner',
    });
    console.log('Owner created');
  } else if (owner.role !== 'owner') {
    console.error(
      `A user with email ${OWNER_EMAIL} already exists with role '${owner.role}'. ` +
      'Refusing to promote to owner — remove the existing account or use a different email.'
    );
    process.exit(1);
  } else {
    console.log('Owner already exists');
  }

  process.exit(0);
};

seedOwner().catch((error) => {
  console.error(error.message);
  process.exit(1);
});