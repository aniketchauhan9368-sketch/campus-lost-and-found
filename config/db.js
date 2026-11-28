const mongoose = require('mongoose');

// Connects the application to MongoDB using the address written in the .env file.
async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus_lost_found';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log('MongoDB connected: ' + mongoose.connection.host + '/' + mongoose.connection.name);
  } catch (err) {
    console.error('\nCould not connect to MongoDB at: ' + uri);
    console.error('Reason: ' + err.message);
    console.error('Fix: make sure MongoDB is installed and running (see README.md, Step 5).\n');
    process.exit(1);
  }
}

module.exports = connectDB;
