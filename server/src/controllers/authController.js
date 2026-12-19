const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');

const signToken = (userId) =>
  jwt.sign({ id: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, department, phone } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name,
    email,
    password,
    department: department || '',
    phone: phone || '',
    role: 'user', // Never allow self-assigning admin role via public registration
  });

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: { token, user },
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken(user._id);

  res.json({
    success: true,
    message: 'Signed in successfully.',
    data: { token, user: user.toJSON() },
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { user: req.user },
  });
});

module.exports = { register, login, getMe };
