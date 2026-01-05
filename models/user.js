const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },

  email: {
    type: String,
    required: true,
    unique: true
  },

  image: { type: String, default: '' },

  password: {
    type: String,
    select: false
  },

  isVerified: {
    type: Boolean,
    default: false
  },

  resetPasswordToken: String,
  resetPasswordExpire: Date
}, { timestamps: true });

const User = mongoose.model('user', userSchema)

module.exports = User