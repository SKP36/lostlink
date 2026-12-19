const mongoose = require('mongoose');
const { MATCH_STATUSES } = require('../utils/constants');

const matchSchema = new mongoose.Schema(
  {
    lostItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
      index: true,
    },
    foundItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
      index: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      index: true,
    },
    breakdown: {
      category: { type: Number, default: 0 },
      location: { type: Number, default: 0 },
      description: { type: Number, default: 0 },
      attributes: { type: Number, default: 0 },
      date: { type: Number, default: 0 },
    },
    reasons: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: MATCH_STATUSES,
      default: 'suggested',
      index: true,
    },
    notified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

matchSchema.index({ lostItem: 1, foundItem: 1 }, { unique: true });

module.exports = mongoose.model('Match', matchSchema);
