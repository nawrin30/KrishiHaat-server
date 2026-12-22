const Batch = require('./batch.model');
const Crop = require('../crop/crop.model');
const Order = require('../order/order.model');
const User = require('../user/user.model');
const service = require('./batch.service');

exports.list = async (req, res) => res.json(await service.list(req.query));
exports.getOne = async (req, res) => {
  const batch = await Batch.findById(req.params.id);
  if (!batch) return res.status(404).json({ message: 'Batch not found' });
  res.json(batch);
};
exports.create = async (req, res) => {
  const crop = await Crop.findOne({ _id: req.body.cropId, isActive: true });
  if (!crop) return res.status(400).json({ message: 'Choose an active crop' });
  const totalKg = Number(req.body.totalKg);
  if (!Number.isFinite(totalKg) || totalKg <= 0) return res.status(400).json({ message: 'Total kg must be positive' });
  const operator = await User.findById(req.user.id);
  const batch = await Batch.create({
    cropId: crop._id, title: req.body.title, description: req.body.description, image: req.body.image,
    district: req.body.district, harvestDate: req.body.harvestDate, totalKg, availableKg: totalKg,
    pricePerKg: Number(req.body.pricePerKg), minOrderKg: Number(req.body.minOrderKg), deliveryCharge: Number(req.body.deliveryCharge || 0),
    cropName: crop.name, category: crop.category, status: 'open', operatorName: operator.name,
    operatorEmail: req.user.email, farmName: operator.farmName
  });
  res.status(201).json(batch);
};
exports.update = async (req, res) => {
  const batch = await Batch.findOne({ _id: req.params.id, operatorEmail: req.user.email, status: 'open' });
  if (!batch) return res.status(404).json({ message: 'Open batch not found' });
  const sold = batch.totalKg - batch.availableKg;
  if (req.body.totalKg !== undefined && Number(req.body.totalKg) < sold) return res.status(400).json({ message: 'Total kg cannot be below already sold kg' });
  const editable = ['title','description','image','district','harvestDate','pricePerKg','minOrderKg','deliveryCharge'];
  for (const key of editable) if (req.body[key] !== undefined) batch[key] = req.body[key];
  if (req.body.totalKg !== undefined) batch.availableKg = Number(req.body.totalKg) - sold;
  await batch.save();
  res.json(batch);
};
exports.remove = async (req, res) => {
  const batch = await Batch.findOne({ _id: req.params.id, operatorEmail: req.user.email, status: 'open' });
  if (!batch) return res.status(404).json({ message: 'Open batch not found' });
  if (await Order.exists({ batchId: batch._id, status: { $in: ['confirmed','dispatched','delivered'] } }))
    return res.status(409).json({ message: 'Batch has confirmed orders and cannot be deleted' });
  await batch.deleteOne();
  res.json({ message: 'Batch deleted' });
};
exports.changeStatus = async (req, res) => {
  const batch = await Batch.findOne({ _id: req.params.id, operatorEmail: req.user.email });
  if (!batch) return res.status(404).json({ message: 'Batch not found' });
  const next = req.body.status;
  const allowed = (batch.status === 'open' && ['dispatched','cancelled'].includes(next)) ||
    (batch.status === 'dispatched' && next === 'delivered');
  if (!allowed) return res.status(400).json({ message: 'Invalid batch status transition' });
  batch.status = next;
  await batch.save();
  const map = { dispatched: 'dispatched', delivered: 'delivered', cancelled: 'cancelled' };
  const update = { status: map[next] };
  if (next === 'cancelled') update.paymentStatus = 'refund_pending';
  await Order.updateMany({ batchId: batch._id, status: { $in: ['confirmed','dispatched'] } }, { $set: update });
  res.json(batch);
};
exports.orders = async (req, res) => {
  const batch = await Batch.findOne({ _id: req.params.id, operatorEmail: req.user.email });
  if (!batch) return res.status(404).json({ message: 'Batch not found' });
  res.json(await Order.find({ batchId: batch._id }).sort({ createdAt: -1 }));
};

exports.mine = async (req, res) => res.json(await Batch.find({ operatorEmail: req.user.email }).sort({ createdAt: -1 }));
