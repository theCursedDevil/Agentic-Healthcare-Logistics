const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { AuditLog } = require('../models/Itinerary');
const { authMiddleware } = require('../middleware/authMiddleware');

/* ── Helpers ── */
const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const sendToken = (res, user, statusCode = 200) => {
  const token = signToken(user._id);
  res.status(statusCode).json({
    token,
    user: {
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      phone: user.phone,
      language: user.language,
      profileComplete: user.profileComplete,
      aadhaarVerified: user.aadhaarVerified,
    },
  });
};

/* ── POST /api/auth/register ── */
router.post(
  '/register',
  [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    try {
      const { firstName, lastName, email, password, phone, language } = req.body;

      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(409).json({ message: 'An account with this email already exists' });
      }

      const user = await User.create({
        firstName, lastName, email, password,
        role: 'patient', // public registration is always patient
        phone,
        language: language || 'en-IN',
      });

      // Audit log
      await AuditLog.create({
        userId: user._id,
        action: 'USER_REGISTER',
        resource: 'User',
        resourceId: user._id.toString(),
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
      });

      sendToken(res, user, 201);
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ message: 'Registration failed. Please try again.' });
    }
  }
);

/* ── POST /api/auth/login ── */
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    try {
      const { email, password } = req.body;

      const user = await User.findOne({ email }).select('+password');
      if (!user || !user.isActive) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      // Update last login
      user.lastLogin = new Date();
      await user.save({ validateBeforeSave: false });

      await AuditLog.create({
        userId: user._id,
        action: 'USER_LOGIN',
        resource: 'User',
        resourceId: user._id.toString(),
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
      });

      sendToken(res, user);
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ message: 'Login failed. Please try again.' });
    }
  }
);

/* ── GET /api/auth/me ── */
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch profile' });
  }
});

/* ── PUT /api/auth/profile ── */
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const allowed = ['firstName', 'lastName', 'phone', 'language'];
    const updates = {};
    allowed.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
    if (Object.keys(updates).length > 0) updates.profileComplete = true;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ user });
  } catch (err) {
    res.status(500).json({ message: 'Profile update failed' });
  }
});

/* ── POST /api/auth/change-password ── */
router.post('/change-password', authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Both current and new password required' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Password change failed' });
  }
});

module.exports = router;
