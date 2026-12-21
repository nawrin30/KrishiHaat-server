const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  batchId: mongoose.Schema.Types.ObjectId, tranId: { type: String, required: true },
  valId: String, amount: Number, currency: { type: String, default: 'BDT' },
  status: { type: String, enum: ['VALID','DEMO_VALID','FAILED','CANCELLED'], required: true },
  cardType: String, buyerEmail: String, operatorEmail: String, cropName: String
}, { timestamps: { createdAt: true, updatedAt: false } });
module.exports = mongoose.model('Payment', schema);
