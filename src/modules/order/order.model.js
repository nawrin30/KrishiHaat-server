const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true },
  batchTitle: String, cropName: String, image: String, harvestDate: Date,
  operatorEmail: String, farmName: String,
  buyerName: String, buyerEmail: { type: String, required: true },
  buyerPhone: String, deliveryAddress: String, deliveryDistrict: String,
  quantityKg: { type: Number, min: 1, required: true },
  pricePerKg: Number, deliveryCharge: Number, totalAmount: Number,
  status: { type: String, enum: ['pending','confirmed','dispatched','delivered','failed','cancelled'], default: 'pending' },
  paymentStatus: { type: String, enum: ['unpaid','paid','refund_pending'], default: 'unpaid' },
  paymentProcessing: { type: Boolean, default: false },
  tranId: { type: String, unique: true, required: true }
}, { timestamps: { createdAt: true, updatedAt: true } });
module.exports = mongoose.model('Order', schema);
