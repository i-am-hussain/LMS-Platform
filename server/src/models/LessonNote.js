import mongoose from 'mongoose';

const lessonNoteSchema = new mongoose.Schema(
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
    lessonId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    body: {
      type: String,
      trim: true,
      maxlength: [5000, 'Note cannot be longer than 5000 characters'],
      default: '',
    },
  },
  { timestamps: true, versionKey: false }
);

lessonNoteSchema.index({ student: 1, course: 1, lessonId: 1 }, { unique: true });

export const LessonNote = mongoose.model('LessonNote', lessonNoteSchema);
