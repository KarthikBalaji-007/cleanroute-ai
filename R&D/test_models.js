const mongoose = require('mongoose');

// Assuming your models are in the specified backend structure
const User = require('../backend/models/User');
const Report = require('../backend/models/Report');
const Bin = require('../backend/models/Bin');

// --- CONFIGURATION ---
// Make sure to add your MongoDB connection string.
// You should be using environment variables for this!
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/cleanroute_test';

async function testModels() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('MongoDB connected successfully.');

    // Test User Model
    console.log('Testing User model...');
    const userCount = await User.countDocuments();
    console.log(`Found ${userCount} users.`);

    // Test Report Model
    console.log('Testing Report model...');
    const reportCount = await Report.countDocuments();
    console.log(`Found ${reportCount} reports.`);

    // Test Bin Model
    console.log('Testing Bin model...');
    const binCount = await Bin.countDocuments();
    console.log(`Found ${binCount} bins.`);

    console.log('\n✅ All models seem to be working correctly!');
  } catch (error) {
    console.error('❌ Error during model testing:', error.message);
  } finally {
    // Disconnect from the database
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

testModels();