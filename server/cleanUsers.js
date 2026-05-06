const dotenv = require('dotenv');
dotenv.config({ path: '../.env' });

const mongoose = require('mongoose');

const cleanDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');
    
    // Drop users collection
    await mongoose.connection.db.dropCollection('users');
    console.log('✅ Users collection dropped');
    
    console.log('🎉 Database cleaned! You can now register fresh users.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

cleanDatabase();
