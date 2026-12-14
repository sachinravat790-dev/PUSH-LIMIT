import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
      immutable: true,
    },
    type: {
      type: String,
      enum: ['order', 'payment', 'return', 'offer', 'security'],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    channels: {
      sms: { type: String, enum: ['sent', 'queued', 'skipped', 'failed'], default: 'skipped' },
      whatsapp: { type: String, enum: ['sent', 'queued', 'skipped', 'failed'], default: 'skipped' },
      email: { type: String, enum: ['sent', 'queued', 'skipped', 'failed'], default: 'skipped' },
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    metadata: {
      orderNumber: { type: String, trim: true },
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ userId: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
