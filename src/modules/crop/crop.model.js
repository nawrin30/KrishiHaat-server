const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  category: { type: String, enum: ['Fruit','Vegetable','Rice & Grain','Fish','Honey & Dairy','Spice'], required: true },
  image: String, season: String, description: String,
  isActive: { type: Boolean, default: true }
}, { timestamps: { createdAt: true, updatedAt: false } });
module.exports = mongoose.model('Crop', schema);
