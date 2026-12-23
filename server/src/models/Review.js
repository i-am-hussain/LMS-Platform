import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: [2000, 'Review cannot be longer than 2000 characters'],
      default: '',
    },
  },
  { timestamps: true, versionKey: false }
);

reviewSchema.index({ course: 1, student: 1 }, { unique: true });

export const Review = mongoose.model('Review', reviewSchema);
