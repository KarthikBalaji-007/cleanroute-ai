const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true,
    select: false // This is crucial for security
  },
  role: {
    type: String,
    enum: ['citizen', 'admin', 'operator'],
    default: 'citizen'
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);