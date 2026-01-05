const mongoose = require('mongoose');

const OtpSchema = new mongoose.Schema({
      userId: mongoose.Schema.Types.ObjectId,
      otpHash: String,
      expiresAt: Date,

    resendCount: {
    type: Number,
    default: 0,
    },

    lastSentAt: {
    type: Date,
    default: Date.now,
    },
})

const Otp = mongoose.model('otp', OtpSchema);

module.exports = Otp;