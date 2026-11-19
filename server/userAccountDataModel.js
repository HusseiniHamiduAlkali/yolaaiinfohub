const mongoose = require('mongoose');
const { USER_ACCOUNT_DATA_KEYS } = require('./userAccountDataValidation');

const userAccountDataSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  key: { type: String, enum: USER_ACCOUNT_DATA_KEYS, required: true },
  value: { type: mongoose.Schema.Types.Mixed, required: true },
  updatedAt: { type: Date, default: Date.now },
});

userAccountDataSchema.index({ userId: 1, key: 1 }, { unique: true });

module.exports = {
  UserAccountData: mongoose.models.UserAccountData
    || mongoose.model('UserAccountData', userAccountDataSchema),
};
