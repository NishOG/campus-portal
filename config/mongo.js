const mongoose = require('mongoose');

const connectMongo = async () => {
  const mongoUrl = process.env.MONGODB_URL;

  if (!mongoUrl) {
    throw new Error('MONGODB_URL is missing in .env');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  await mongoose.connect(mongoUrl);
  console.log('Connected to MongoDB');
  return mongoose.connection;
};

module.exports = { connectMongo };