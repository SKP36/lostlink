const mongoose = require('mongoose');
const { CLAIM_STATUSES } = require('../utils/constants');

const claimSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
      index: true,
    },
    matchedItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      default: null,
    },
    claimant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    ownershipProof: {
      type: String,
      required: [true, 'Please provide proof or distinguishing details to verify ownership'],
      trim: true,
      minlength: [10, 'Ownership proof must be at least 10 characters'],
      maxlength: [1000, 'Ownership proof cannot exceed 1000 characters'],
    },
    contactInfo: {
      type: String,
      required: [true, 'Contact information is required for pickup coordination'],
      trim: true,
      maxlength: [160, 'Contact info cannot exceed 160 characters'],
    },
    status: {
      type: String,
      enum: CLAIM_STATUSES,
      default: 'pending',
      index: true,
    },
    adminNote: {
      type: String,
      trim: true,
      maxlength: [500, 'Admin note cannot exceed 500 characters'],
      default: '',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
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

claimSchema.index({ item: 1, claimant: 1, status: 1 });

module.exports = mongoose.model('Claim', claimSchema);
