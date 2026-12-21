const Batch = require('../batch/batch.model');
const Payment = require('../payment/payment.model');
exports.stats = async (req, res) => {
  const email = req.user.email;
  const [batchStats, revenue] = await Promise.all([
    Batch.aggregate([{ $match: { operatorEmail: email } }, { $group: {
      _id: null, totalBatches: { $sum: 1 },
      openBatches: { $sum: { $cond: [{ $eq: ['$status','open'] }, 1, 0] } },
      totalKgSold: { $sum: { $subtract: ['$totalKg','$availableKg'] } }
    }}]),
    Payment.aggregate([{ $match: { operatorEmail: email, status: { $in: ['VALID', 'DEMO_VALID'] } } }, { $group: { _id: null, revenue: { $sum: '$amount' } } }])
  ]);
  res.json({ ...(batchStats[0] || { totalBatches: 0, openBatches: 0, totalKgSold: 0 }), revenue: revenue[0]?.revenue || 0 });
};
