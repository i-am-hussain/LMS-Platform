import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: [30, 'Code cannot be longer than 30 characters'],
    },
    percentOff: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
    },
    maxUses: {
      type: Number,
      min: 0,
      default: 0,
    },
    usedCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    active: {
      type: Boolean,
      default: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true, versionKey: false }
);

couponSchema.index({ course: 1, code: 1 }, { unique: true });

export const Coupon = mongoose.model('Coupon', couponSchema);
