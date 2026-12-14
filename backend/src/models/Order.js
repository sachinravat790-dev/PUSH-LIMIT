import mongoose from 'mongoose';

const orderItemSnapshotSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    title: { type: String, required: true, trim: true },
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    image: { type: String, trim: true, default: '' },
    unitPriceInr: { type: Number, required: true, min: 1 },
    quantity: { type: Number, required: true, min: 1, max: 10 },
    lineTotalInr: { type: Number, required: true, min: 1 },
  },
  { _id: true }
);

const trackingEventSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled'],
      required: true,
    },
    note: { type: String, trim: true, maxlength: 200 },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const shippingAddressSnapshotSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    houseStreet: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    type: { type: String, enum: ['home', 'office'], default: 'home' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
      immutable: true,
    },
    items: {
      type: [orderItemSnapshotSchema],
      required: true,
      validate: [(val) => val.length > 0, 'Order must contain at least one item'],
    },
    subtotalInr: { type: Number, required: true, min: 1 },
    discountInr: { type: Number, default: 0, min: 0 },
    shippingInr: { type: Number, default: 0, min: 0 },
    totalInr: { type: Number, required: true, min: 1 },
    couponCode: { type: String, trim: true, uppercase: true, default: null },
    paymentMethod: {
      type: String,
      enum: ['UPI', 'CARD', 'NET_BANKING', 'COD'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
      default: 'PENDING',
    },
    paymentGatewayOrderId: { type: String, trim: true, select: false },
    paymentGatewayPaymentId: { type: String, trim: true, select: false },
    isMobileVerifiedAtOrder: {
      type: Boolean,
      required: true,
      validate: [
        (val) => val === true,
        'Orders require verified mobile OTP or authenticated account',
      ],
    },
    orderStatus: {
      type: String,
      enum: ['Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled'],
      default: 'Placed',
    },
    trackingHistory: {
      type: [trackingEventSchema],
      default: [{ status: 'Placed', note: 'Order placed successfully' }],
    },
    shippingAddress: {
      type: shippingAddressSnapshotSchema,
      required: true,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ userId: 1, createdAt: -1 });

/**
 * Checks whether the order is eligible for return/exchange within windowDays (default 7).
 */
orderSchema.methods.isReturnEligible = function isReturnEligible(windowDays = 7) {
  if (this.orderStatus !== 'Delivered' || !this.deliveredAt) {
    return false;
  }
  const msInDay = 24 * 60 * 60 * 1000;
  const deadline = new Date(this.deliveredAt.getTime() + windowDays * msInDay);
  return Date.now() <= deadline.getTime();
};

export const Order = mongoose.model('Order', orderSchema);
