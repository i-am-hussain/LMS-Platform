import mongoose from 'mongoose';

const wishlistSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
  },
  { timestamps: true, versionKey: false }
);

wishlistSchema.index({ user: 1, course: 1 }, { unique: true });

export const Wishlist = mongoose.model('Wishlist', wishlistSchema);
