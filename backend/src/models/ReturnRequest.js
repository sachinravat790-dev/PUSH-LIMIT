import mongoose from 'mongoose';

const returnStatusEventSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: [
        'Requested',
        'Approved',
        'Rejected',
        'Pickup Scheduled',
        'Picked Up',
        'Refunded',
        'Exchanged',
      ],
      required: true,
    },
    note: { type: String, trim: true, maxlength: 250 },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const returnRequestSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
      immutable: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true,
      immutable: true,
    },
    orderItemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      immutable: true,
    },
    type: {
      type: String,
      enum: ['return', 'exchange'],
      required: true,
    },
    reason: {
      type: String,
      enum: [
        'Size issue',
        'Damaged product',
        'Wrong item delivered',
        'Quality not as expected',
        'Defective',
        'Other',
      ],
      required: true,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    photos: {
      type: [String],
      validate: [
        (arr) => arr.length >= 1 && arr.length <= 4,
        'Between 1 and 4 product photos are required',
      ],
    },
    exchangePreference: {
      size: { type: String, trim: true, maxlength: 20 },
      color: { type: String, trim: true, maxlength: 40 },
    },
    status: {
      type: String,
      enum: [
        'Requested',
        'Approved',
        'Rejected',
        'Pickup Scheduled',
        'Picked Up',
        'Refunded',
        'Exchanged',
      ],
      default: 'Requested',
    },
    statusHistory: {
      type: [returnStatusEventSchema],
      default: [{ status: 'Requested', note: 'Return/Exchange requested by buyer' }],
    },
  },
  {
    timestamps: true,
  }
);

returnRequestSchema.index({ userId: 1, orderId: 1, orderItemId: 1 }, { unique: true });

export const ReturnRequest = mongoose.model('ReturnRequest', returnRequestSchema);
