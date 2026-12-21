const jwt = require('jsonwebtoken');
const User = require('../modules/user/user.model');

async function verifyToken(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Unauthorized: token required' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findOne({ email: decoded.email }).lean();
    if (!user) return res.status(401).json({ message: 'Unauthorized: account not found' });
    req.user = { id: user._id, email: user.email, role: user.role, isVerified: user.isVerified };
    next();
  } catch (_err) {
    return res.status(401).json({ message: 'Unauthorized: invalid or expired token' });
  }
}
const allow = (role) => (req, res, next) =>
  req.user?.role === role ? next() : res.status(403).json({ message: 'Forbidden' });
const verifyUser = allow('user');
const verifyAdmin = allow('admin');
const verifyOperatorRole = allow('operator');
const verifyOperator = (req, res, next) => {
  if (req.user?.role !== 'operator') return res.status(403).json({ message: 'Forbidden' });
  if (!req.user.isVerified) return res.status(403).json({ message: 'Operator verification required' });
  next();
};
module.exports = { verifyToken, verifyUser, verifyOperator, verifyOperatorRole, verifyAdmin };
