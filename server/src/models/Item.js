const mongoose = require('mongoose');
const { ITEM_CATEGORIES, ITEM_TYPES, ITEM_STATUSES } = require('../utils/constants');

const itemSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ITEM_TYPES,
      required: [true, 'Item report type (lost or found) is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Please provide at least 10 characters describing the item'],
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
    },
    category: {
      type: String,
      enum: ITEM_CATEGORIES,
      required: [true, 'Category is required'],
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      minlength: [2, 'Location must be at least 2 characters'],
      maxlength: [120, 'Location cannot exceed 120 characters'],
      index: true,
    },
    locationDetail: {
      type: String,
      trim: true,
      maxlength: [200, 'Location detail cannot exceed 200 characters'],
      default: '',
    },
    dateOccurred: {
      type: Date,
      required: [true, 'Date lost/found is required'],
      index: true,
    },
    color: {
      type: String,
      trim: true,
      maxlength: [40, 'Color cannot exceed 40 characters'],
      default: '',
    },
    brand: {
      type: String,
      trim: true,
      maxlength: [60, 'Brand cannot exceed 60 characters'],
      default: '',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ITEM_STATUSES,
      default: 'open',
      index: true,
    },
    contactPreference: {
      type: String,
      enum: ['platform', 'email', 'phone'],
      default: 'platform',
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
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

itemSchema.index({ title: 'text', description: 'text', location: 'text', color: 'text', brand: 'text' });

module.exports = mongoose.model('Item', itemSchema);
