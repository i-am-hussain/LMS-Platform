import mongoose from 'mongoose';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { Wishlist } from '../models/Wishlist.js';
import { LessonNote } from '../models/LessonNote.js';
import { Bookmark } from '../models/Bookmark.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { serializeCourseSummary } from '../utils/serializers.js';

const educatorFields = 'name role headline bio avatarUrl';
const courseFields = 'title thumbnailUrl category level price status lessons educator enrollmentCount ratingAverage ratingCount subtitle description outcomes createdAt updatedAt publishedAt';

async function findCourse(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Course not found.');
  const course = await Course.findById(id);
  if (!course) throw new ApiError(404, 'Course not found.');
  return course;
}

/** GET /api/wishlist */
export const listWishlist = asyncHandler(async (req, res) => {
  const items = await Wishlist.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate({ path: 'course', populate: { path: 'educator', select: educatorFields } });
  const courses = items
    .filter((item) => item.course)
    .map((item) => ({
      ...serializeCourseSummary(item.course),
      wishlistId: String(item._id),
      savedAt: item.createdAt,
    }));
  res.json({ courses });
});

/** POST /api/wishlist/:courseId — add or remove a course from the wishlist. */
export const toggleWishlist = asyncHandler(async (req, res) => {
  const course = await findCourse(req.params.courseId);
  if (course.status !== 'published') throw new ApiError(404, 'Course not found.');

  const existing = await Wishlist.findOne({ user: req.user._id, course: course._id });
  if (existing) {
    await existing.deleteOne();
    return res.json({ inWishlist: false, message: 'Removed from your wishlist.' });
  }
  await Wishlist.create({ user: req.user._id, course: course._id });
  res.status(201).json({ inWishlist: true, message: 'Saved to your wishlist.' });
});

/** GET /api/notes?courseId= — the student's lesson notes and bookmarks. */
export const listNotes = asyncHandler(async (req, res) => {
  const filter = { student: req.user._id };
  const bookmarkFilter = { student: req.user._id };
  if (req.query.courseId) {
    if (!mongoose.isValidObjectId(req.query.courseId)) throw new ApiError(400, 'Invalid course.');
    filter.course = req.query.courseId;
    bookmarkFilter.course = req.query.courseId;
  }

  const [notes, bookmarks] = await Promise.all([
    LessonNote.find(filter).sort({ updatedAt: -1 }).limit(200).populate('course', 'title thumbnailUrl'),
    Bookmark.find(bookmarkFilter).sort({ createdAt: -1 }).limit(300).populate('course', 'title thumbnailUrl'),
  ]);

  res.json({
    notes: notes
      .filter((note) => note.course)
      .map((note) => ({
        _id: String(note._id),
        course: { _id: String(note.course._id), title: note.course.title, thumbnailUrl: note.course.thumbnailUrl || '' },
        lessonId: String(note.lessonId),
        body: note.body,
        updatedAt: note.updatedAt,
      })),
    bookmarks: bookmarks
      .filter((bookmark) => bookmark.course)
      .map((bookmark) => ({
        _id: String(bookmark._id),
        course: { _id: String(bookmark.course._id), title: bookmark.course.title },
        lessonId: String(bookmark.lessonId),
        createdAt: bookmark.createdAt,
      })),
  });
});

/** PUT /api/notes — save (or clear) a note for one lesson. */
export const saveNote = asyncHandler(async (req, res) => {
  const { courseId, lessonId } = req.body;
  if (!mongoose.isValidObjectId(courseId) || !mongoose.isValidObjectId(lessonId)) {
    throw new ApiError(400, 'A valid course and lesson are required.');
  }
  const [course, enrollment] = await Promise.all([
    Course.findById(courseId),
    Enrollment.findOne({ student: req.user._id, course: courseId }),
  ]);
  if (!course) throw new ApiError(404, 'Course not found.');
  if (!enrollment) throw new ApiError(403, 'Enroll in this course to take notes.');
  if (!course.lessons.id(lessonId)) throw new ApiError(404, 'Lesson not found in this course.');

  const body = String(req.body.body ?? '').trim().slice(0, 5000);
  if (!body) {
    await LessonNote.deleteOne({ student: req.user._id, course: course._id, lessonId });
    return res.json({ note: null });
  }
  const note = await LessonNote.findOneAndUpdate(
    { student: req.user._id, course: course._id, lessonId },
    { body },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json({
    note: {
      _id: String(note._id),
      course: { _id: String(course._id), title: course.title, thumbnailUrl: course.thumbnailUrl || '' },
      lessonId: String(lessonId),
      body: note.body,
      updatedAt: note.updatedAt,
    },
  });
});

/** DELETE /api/notes/:id */
export const deleteNote = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Note not found.');
  const note = await LessonNote.findById(req.params.id);
  if (!note) throw new ApiError(404, 'Note not found.');
  if (String(note.student) !== String(req.user._id)) throw new ApiError(403, 'You can only delete your own notes.');
  await note.deleteOne();
  res.json({ message: 'Note deleted.' });
});

/** POST /api/notes/bookmarks — toggle a lesson bookmark. */
export const toggleBookmark = asyncHandler(async (req, res) => {
  const { courseId, lessonId } = req.body;
  if (!mongoose.isValidObjectId(courseId) || !mongoose.isValidObjectId(lessonId)) {
    throw new ApiError(400, 'A valid course and lesson are required.');
  }
  const [course, enrollment] = await Promise.all([
    Course.findById(courseId),
    Enrollment.findOne({ student: req.user._id, course: courseId }),
  ]);
  if (!course) throw new ApiError(404, 'Course not found.');
  if (!enrollment) throw new ApiError(403, 'Enroll in this course to bookmark lessons.');
  if (!course.lessons.id(lessonId)) throw new ApiError(404, 'Lesson not found in this course.');

  const existing = await Bookmark.findOne({ student: req.user._id, course: course._id, lessonId });
  if (existing) {
    await existing.deleteOne();
    return res.json({ bookmarked: false });
  }
  await Bookmark.create({ student: req.user._id, course: course._id, lessonId });
  res.status(201).json({ bookmarked: true });
});
