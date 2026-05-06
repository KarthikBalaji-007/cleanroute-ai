const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

// Helper to generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { id: userId }, 
    process.env.JWT_SECRET, 
    { expiresIn: '7d' }
  );
};

// @desc    Register a new user
// @route   POST /api/auth/register
exports.register = async (req, res) => {
  try {
    let { name, email, password, role } = req.body;

    // Validate inputs
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, error: 'Please provide all required fields' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters long' });
    }

    // Normalize email
    email = email.toLowerCase().trim();

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'User with this email already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Save user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || 'citizen' // Default to citizen
    });

    // Generate token & respond in expected frontend format
    const token = generateToken(user._id);
    res.status(201).json({
      data: { token, userId: user._id, name: user.name, role: user.role }
    });

  } catch (error) {
    logger.error('Registration failed', { errorMessage: error.message });
    res.status(500).json({ success: false, error: 'Server error during registration' });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
exports.login = async (req, res) => {
  try {
    let { email, password } = req.body;

    if (!email || !password) return res.status(400).json({ success: false, error: 'Please provide email and password' });
    
    email = email.toLowerCase().trim();

    // Find user and compare password
    // We MUST explicitly select the password field here
    const user = await User.findOne({ email }).select('+password'); 
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }

    // Generate token & respond
    const token = generateToken(user._id);
    res.status(200).json({
      data: { token, userId: user._id, name: user.name, role: user.role }
    });
  } catch (error) {
    logger.error('Login failed', { errorMessage: error.message });
    res.status(500).json({ success: false, error: 'Server error during login' });
  }
};
