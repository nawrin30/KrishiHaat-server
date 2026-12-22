const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  cropId: { type: mongoose.Schema.Types.ObjectId, ref: 'Crop', required: true },
  cropName: String, category: String, title: { type: String, required: true },
  description: String, image: String, district: { type: String, required: true },
  harvestDate: { type: Date, required: true },
  totalKg: { type: Number, min: 1, required: true },
  availableKg: { type: Number, min: 0, required: true },
  pricePerKg: { type: Number, min: 1, required: true },
  minOrderKg: { type: Number, min: 1, default: 1 },
  deliveryCharge: { type: Number, min: 0, default: 0 },
  status: { type: String, enum: ['open','dispatched','delivered','cancelled'], default: 'open' },
  operatorName: String, operatorEmail: { type: String, required: true }, farmName: String
}, { timestamps: { createdAt: true, updatedAt: true } });
schema.index({ title: 'text', cropName: 'text' });
module.exports = mongoose.model('Batch', schema);
