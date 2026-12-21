const Crop = require('./crop.model');
const Batch = require('../batch/batch.model');
exports.list = async (_req, res) => res.json(await Crop.find().sort({ name: 1 }));
exports.create = async (req, res) => {
  const crop = await Crop.create(req.body);
  res.status(201).json(crop);
};
exports.update = async (req, res) => {
  const crop = await Crop.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!crop) return res.status(404).json({ message: 'Crop not found' });
  res.json(crop);
};
exports.remove = async (req, res) => {
  if (await Batch.exists({ cropId: req.params.id })) return res.status(409).json({ message: 'Crop is used by a batch; deactivate it instead.' });
  const crop = await Crop.findByIdAndDelete(req.params.id);
  if (!crop) return res.status(404).json({ message: 'Crop not found' });
  res.json({ message: 'Crop deleted' });
};
