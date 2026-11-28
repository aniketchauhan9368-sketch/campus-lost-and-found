// Run with:  npm run seed
// WARNING: this DELETES all existing data and creates fresh demo data.
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { seedDatabase } = require('./seedData');

(async () => {
  await connectDB();
  await seedDatabase({ reset: true });
  await mongoose.disconnect();
  console.log('Done. You can now run: npm start');
})();
