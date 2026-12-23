import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: true,
      trim: true,
      maxlength: [600, 'Question cannot be longer than 600 characters'],
    },
    options: {
      type: [String],
      default: [],
    },
    correctIndex: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { _id: true }
);

const quizSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      trim: true,
      maxlength: [140, 'Quiz title cannot be longer than 140 characters'],
      default: 'Course quiz',
    },
    passPercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 60,
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
  },
  { timestamps: true, versionKey: false }
);

export const Quiz = mongoose.model('Quiz', quizSchema);
