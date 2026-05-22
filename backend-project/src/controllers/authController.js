const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '7d',
  });

// Friendly error mapper — never expose raw DB/server errors to frontend
const friendlyError = (error) => {
  if (error.name === 'ValidationError') {
    const msgs = Object.values(error.errors).map((e) => e.message);
    return { status: 400, message: msgs.join('. ') };
  }
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'field';
    const label = field === 'username' ? 'Username' : field === 'email' ? 'Email' : 'This value';
    return { status: 409, message: `${label} is already taken. Please choose another.` };
  }
  return { status: 500, message: 'Something went wrong. Please try again.' };
};

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { username, password, email } = req.body;

    if (!username || !password || !email) {
      return res.status(400).json({ message: 'Username, email and password are all required.' });
    }
    if (username.trim().length < 3) {
      return res.status(400).json({ message: 'Username must be at least 3 characters.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    const existingUser = await User.findOne({ username: username.trim() });
    if (existingUser) {
      return res.status(409).json({ message: 'That username is already taken. Please choose another.' });
    }
    const existingEmail = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingEmail) {
      return res.status(409).json({ message: 'An account with that email already exists. Try signing in.' });
    }

    const user = await User.create({
      username: username.trim(),
      password,
      email: email.toLowerCase().trim(),
    });
    const token = generateToken(user._id);

    res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: { id: user._id, username: user.username, email: user.email },
    });
  } catch (error) {
    const { status, message } = friendlyError(error);
    res.status(status).json({ message });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required.' });
    }
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ message: 'Incorrect username or password.' });
    }
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Incorrect username or password.' });
    }
    const token = generateToken(user._id);
    req.session.userId = user._id;
    req.session.username = user.username;
    res.json({
      message: 'Login successful.',
      token,
      user: { id: user._id, username: user.username, email: user.email },
    });
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

// POST /api/auth/logout
const logout = (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ message: 'Logout failed. Please try again.' });
    res.clearCookie('connect.sid');
    res.json({ message: 'Logged out successfully.' });
  });
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password -resetOtp -resetOtpExpiry');
    if (!user) return res.status(404).json({ message: 'Account not found.' });
    res.json({ loggedIn: true, user: { id: user._id, username: user.username, email: user.email } });
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

// POST /api/auth/forgot-password
// Verifies email exists in DB, generates OTP, returns only the code
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ message: 'Email address is required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      // Explicit: tell user the email is not registered
      return res.status(404).json({
        message: 'No account found with that email address. Please check and try again.',
      });
    }

    // Generate 6-digit OTP
    const otp = crypto.randomInt(100000, 999999).toString();
    user.resetOtp = otp;
    user.resetOtpExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 min
    await user.save({ validateBeforeSave: false });

    // Return only the OTP code — no dev/production labels
    res.json({
      message: 'A verification code has been sent.',
      otp,
      username: user.username,
    });
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

// POST /api/auth/verify-otp
const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and verification code are required.' });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !user.resetOtp) {
      return res.status(400).json({ message: 'Verification code is invalid or has expired.' });
    }
    if (user.resetOtp !== otp.toString().trim()) {
      return res.status(400).json({ message: 'Incorrect verification code. Please try again.' });
    }
    if (new Date() > user.resetOtpExpiry) {
      return res.status(400).json({ message: 'Verification code has expired. Please request a new one.' });
    }
    res.json({ message: 'Code verified successfully.', email: user.email });
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: 'Email, verification code and new password are all required.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !user.resetOtp) {
      return res.status(400).json({ message: 'Verification code is invalid or has expired.' });
    }
    if (user.resetOtp !== otp.toString().trim()) {
      return res.status(400).json({ message: 'Incorrect verification code.' });
    }
    if (new Date() > user.resetOtpExpiry) {
      return res.status(400).json({ message: 'Verification code has expired. Please request a new one.' });
    }
    user.password = newPassword;
    user.resetOtp = null;
    user.resetOtpExpiry = null;
    await user.save();
    res.json({ message: 'Password reset successfully. You can now sign in.' });
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
};

module.exports = { register, login, logout, getMe, forgotPassword, verifyOtp, resetPassword };
