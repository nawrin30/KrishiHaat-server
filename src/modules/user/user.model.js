
const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },

  image: String,
  passwordHash: { type: String, select: false },

  role: {
    type: String,
    enum: ['user', 'operator', 'admin'],
    default: 'user'
  },

  phone: String,
  district: String,
  address: String,
  farmName: String,

  isVerified: {
    type: Boolean,
    default: false
  }

}, {
  timestamps: {
    createdAt: true,
    updatedAt: false
  },
  collection: 'users'
});

module.exports =
  mongoose.models.User || mongoose.model('User', schema);
