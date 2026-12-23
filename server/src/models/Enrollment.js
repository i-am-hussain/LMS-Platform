import mongoose from 'mongoose';

const completedLessonSchema = new mongoose.Schema(
  {
    lessonId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const enrollmentSchema = new mongoose.Schema(
  {
    student: {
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
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['free', 'demo'],
      default: 'free',
    },
    completedLessons: {
      type: [completedLessonSchema],
      default: [],
    },
    lastLessonId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    enrolledAt: {
      type: Date,
      default: Date.now,
    },
    lastAccessedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    couponCode: {
      type: String,
      trim: true,
      default: '',
    },
    certificateCode: {
      type: String,
      trim: true,
      default: null,
    },
    certificateIssuedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });
enrollmentSchema.index({ course: 1, enrolledAt: -1 });
enrollmentSchema.index(
  { certificateCode: 1 },
  { unique: true, partialFilterExpression: { certificateCode: { $type: 'string' } } }
);

export const Enrollment = mongoose.model('Enrollment', enrollmentSchema);
