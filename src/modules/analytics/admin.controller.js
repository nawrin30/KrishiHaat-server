const User = require('../user/user.model');
const Batch = require('../batch/batch.model');
const Payment = require('../payment/payment.model');
exports.stats = async (_req, res) => {
  const [users, operators, batches, revenue, chart] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.aggregate([{ $match: { role: 'operator' } }, { $group: { _id: '$isVerified', count: { $sum: 1 } } }]),
    Batch.countDocuments(),
    Payment.aggregate([{ $match: { status: { $in: ['VALID', 'DEMO_VALID'] } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    Payment.aggregate([{ $match: { status: { $in: ['VALID', 'DEMO_VALID'] } } }, { $group: { _id: '$cropName', revenue: { $sum: '$amount' } } }, { $sort: { revenue: -1 } }])
  ]);
  res.json({ users, operators, batches, revenue: revenue[0]?.total || 0, revenueByCrop: chart });
};
exports.users = async (_req, res) => res.json(await User.find().select('-__v').sort({ createdAt: -1 }));
exports.verify = async (req, res) => {
  const user = await User.findOneAndUpdate({ _id: req.params.id, role: 'operator' }, { isVerified: Boolean(req.body.isVerified) }, { new: true });
  if (!user) return res.status(404).json({ message: 'Operator not found' });
  res.json(user);
};

exports.batches = async (_req, res) => res.json(await Batch.find().sort({ createdAt: -1 }));
exports.payments = async (_req, res) => res.json(await Payment.find().sort({ createdAt: -1 }));
