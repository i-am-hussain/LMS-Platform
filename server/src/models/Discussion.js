import mongoose from 'mongoose';

const discussionSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    lessonId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: [3000, 'Message cannot be longer than 3000 characters'],
    },
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Discussion',
      default: null,
      index: true,
    },
  },
  { timestamps: true, versionKey: false }
);

discussionSchema.index({ course: 1, createdAt: -1 });

export const Discussion = mongoose.model('Discussion', discussionSchema);
