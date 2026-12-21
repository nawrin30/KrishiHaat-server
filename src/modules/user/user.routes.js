
const express = require('express');
const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const User = require('./user.model');

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const crypto = require('crypto');
const hashPassword = (password, salt = crypto.randomBytes(16).toString('hex')) => `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
const verifyPassword = (password, stored) => {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
};
const issueToken = (user) => jwt.sign({ email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, district, address, role, farmName } = req.body;
    if (!name || !email || !password || !phone || !district) return res.status(400).json({ message: 'Please complete all required fields.' });
    if (password.length < 6 || !/[A-Z]/.test(password) || !/[a-z]/.test(password)) return res.status(400).json({ message: 'Password must be 6+ characters with uppercase and lowercase letters.' });
    if (await User.exists({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email already exists.' });
    const safeRole = role === 'operator' ? 'operator' : 'user';
    if (safeRole === 'operator' && !farmName) return res.status(400).json({ message: 'Farm / Group name is required.' });
    const user = await User.create({ name, email: email.toLowerCase(), passwordHash: hashPassword(password), phone, district, address, role: safeRole, farmName, isVerified: false });
    return res.status(201).json({ token: issueToken(user), user: { id: user._id, name: user.name, email: user.email, role: user.role, isVerified: user.isVerified } });
  } catch (e) { return res.status(500).json({ message: e.message || 'Registration failed.' }); }
});
router.post('/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() }).select('+passwordHash');
  if (!user || !verifyPassword(req.body.password || '', user.passwordHash)) return res.status(401).json({ message: 'Invalid email or password.' });
  return res.json({ token: issueToken(user), user: { id: user._id, name: user.name, email: user.email, image: user.image, role: user.role, isVerified: user.isVerified } });
});

router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: 'Google credential is required'
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID || !process.env.JWT_SECRET) {
      return res.status(500).json({
        message: 'Authentication configuration is missing'
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();

    if (!payload || !payload.email || !payload.email_verified) {
      return res.status(401).json({
        message: 'Google account verification failed'
      });
    }

    const user = await User.findOneAndUpdate(
      { email: payload.email.toLowerCase() },
      {
        $setOnInsert: {
          name: payload.name || 'Google User',
          email: payload.email.toLowerCase(),
          image: payload.picture || '',
          role: 'user',
          isVerified: true
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true
      }
    );

    const token = jwt.sign(
      { email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Google login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        image: user.image,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Google authentication error:', error.message);

    return res.status(401).json({
      message: 'Google authentication failed'
    });
  }
});

const { verifyToken } = require('../../middleware/auth');
router.get('/me', verifyToken, async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash -__v');
  res.json(user);
});
router.patch('/me', verifyToken, async (req, res) => {
  const allowed = ['name','image','phone','district','address','farmName'];
  const update = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => allowed.includes(k)));
  const user = await User.findByIdAndUpdate(req.user.id, update, { new: true, runValidators: true }).select('-passwordHash -__v');
  res.json(user);
});
module.exports = router;
