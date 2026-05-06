const User = require('../models/User');

/**
 * Get current user profile
 * GET /api/users/me
 */
const getMe = async (req, res, next) => {
  try {
    res.json({ success: true, data: req.user });
  } catch (error) {
    next(error);
  }
};

/**
 * Update own profile
 * PUT /api/users/me
 */
const updateMe = async (req, res, next) => {
  try {
    const { name, password, preferences } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name;
    if (password) user.hashedPassword = password;
    if (preferences) user.preferences = { ...user.preferences, ...preferences };

    await user.save();
    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

/**
 * List all users (admin only)
 * GET /api/users
 */
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find()
      .select('name email role createdAt updatedAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, count: users.length, data: users });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMe, updateMe, getAllUsers };
