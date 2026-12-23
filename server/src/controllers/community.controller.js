import mongoose from 'mongoose';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { Review } from '../models/Review.js';
import { Discussion } from '../models/Discussion.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { serializeUser } from '../utils/serializers.js';

async function findCourse(id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Course not found.');
  const course = await Course.findById(id);
  if (!course) throw new ApiError(404, 'Course not found.');
  return course;
}

async function recalcRating(courseId) {
  const [stats] = await Review.aggregate([
    { $match: { course: new mongoose.Types.ObjectId(String(courseId)) } },
    { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const ratingAverage = stats ? Math.round(stats.avg * 10) / 10 : 0;
  const ratingCount = stats ? stats.count : 0;
  await Course.updateOne({ _id: courseId }, { ratingAverage, ratingCount });
  return { ratingAverage, ratingCount };
}

function serializeReview(review, currentUserId) {
  const obj = typeof review.toObject === 'function' ? review.toObject() : review;
  return {
    _id: String(obj._id),
    rating: obj.rating,
    comment: obj.comment || '',
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    student: serializeUser(obj.student),
    canDelete: Boolean(currentUserId && obj.student && String(obj.student._id || obj.student) === String(currentUserId)),
  };
}

/** GET /api/courses/:courseId/reviews */
export const listReviews = asyncHandler(async (req, res) => {
  const course = await findCourse(req.params.courseId);
  const reviews = await Review.find({ course: course._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('student', 'name avatarUrl headline');
  const isOwner = Boolean(req.user && String(course.educator) === String(req.user._id));
  res.json({
    average: Number(course.ratingAverage) || 0,
    count: Number(course.ratingCount) || 0,
    reviews: reviews.map((review) => {
      const item = serializeReview(review, req.user?._id);
      if (isOwner) item.canDelete = true;
      return item;
    }),
  });
});

/** POST /api/courses/:courseId/reviews — enrolled students rate and review. */
export const createReview = asyncHandler(async (req, res) => {
  const course = await findCourse(req.params.courseId);
  const enrollment = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (!enrollment) throw new ApiError(403, 'Enroll in this course to leave a review.');

  const rating = Math.round(Number(req.body.rating));
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    throw new ApiError(400, 'Choose a rating from 1 to 5 stars.');
  }
  const comment = String(req.body.comment ?? '').trim().slice(0, 2000);

  const review = await Review.findOneAndUpdate(
    { course: course._id, student: req.user._id },
    { rating, comment },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  await review.populate('student', 'name avatarUrl headline');
  const ratingInfo = await recalcRating(course._id);
  res.status(201).json({ review: serializeReview(review, req.user._id), ...ratingInfo });
});

/** DELETE /api/courses/:courseId/reviews/:reviewId */
export const deleteReview = asyncHandler(async (req, res) => {
  const { courseId, reviewId } = req.params;
  const course = await findCourse(courseId);
  if (!mongoose.isValidObjectId(reviewId)) throw new ApiError(404, 'Review not found.');

  const review = await Review.findById(reviewId);
  if (!review || String(review.course) !== String(course._id)) {
    throw new ApiError(404, 'Review not found.');
  }
  const isOwner = String(course.educator) === String(req.user._id);
  if (String(review.student) !== String(req.user._id) && !isOwner) {
    throw new ApiError(403, 'You can only delete your own review.');
  }
  await review.deleteOne();
  const ratingInfo = await recalcRating(course._id);
  res.json({ message: 'Review deleted.', ...ratingInfo });
});

function serializeDiscussion(discussion, currentUserId, isEducatorOwner) {
  const obj = typeof discussion.toObject === 'function' ? discussion.toObject() : discussion;
  return {
    _id: String(obj._id),
    body: obj.body,
    lessonId: obj.lessonId ? String(obj.lessonId) : null,
    parent: obj.parent ? String(obj.parent) : null,
    createdAt: obj.createdAt,
    author: serializeUser(obj.author, { includeEmail: isEducatorOwner }),
    canDelete:
      Boolean(currentUserId && (String(obj.author?._id || obj.author) === String(currentUserId) || isEducatorOwner)),
  };
}

/** GET /api/courses/:courseId/discussions — questions with replies. */
export const listDiscussions = asyncHandler(async (req, res) => {
  const course = await findCourse(req.params.courseId);
  const docs = await Discussion.find({ course: course._id })
    .sort({ createdAt: 1 })
    .limit(400)
    .populate('author', 'name avatarUrl role');
  const isEducatorOwner = Boolean(req.user && String(course.educator) === String(req.user._id));
  const items = docs.map((doc) => serializeDiscussion(doc, req.user?._id, isEducatorOwner));
  const replies = new Map();
  for (const item of items) {
    if (!item.parent) continue;
    if (!replies.has(item.parent)) replies.set(item.parent, []);
    replies.get(item.parent).push(item);
  }
  const threads = items
    .filter((item) => !item.parent)
    .map((item) => ({ ...item, replies: replies.get(item._id) || [] }))
    .reverse();
  res.json({ threads });
});

/** POST /api/courses/:courseId/discussions — ask a question or reply. */
export const createDiscussion = asyncHandler(async (req, res) => {
  const course = await findCourse(req.params.courseId);
  const isOwner = String(course.educator) === String(req.user._id);
  const enrollment = isOwner ? null : await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (!isOwner && !enrollment) throw new ApiError(403, 'Enroll in this course to join the discussion.');

  const body = String(req.body.body ?? '').trim().slice(0, 3000);
  if (body.length < 2) throw new ApiError(400, 'Write a message of at least 2 characters.');

  let parent = null;
  if (req.body.parentId) {
    if (!mongoose.isValidObjectId(req.body.parentId)) throw new ApiError(400, 'Invalid question.');
    const parentDoc = await Discussion.findById(req.body.parentId);
    if (!parentDoc || String(parentDoc.course) !== String(course._id)) {
      throw new ApiError(404, 'Question not found.');
    }
    if (parentDoc.parent) throw new ApiError(400, 'You can only reply to a question.');
    parent = parentDoc._id;
  }

  let lessonId = null;
  if (req.body.lessonId) {
    const lesson = course.lessons.id(req.body.lessonId);
    if (!lesson) throw new ApiError(404, 'Lesson not found.');
    lessonId = lesson._id;
  }

  const doc = await Discussion.create({
    course: course._id,
    lessonId,
    author: req.user._id,
    body,
    parent,
  });
  await doc.populate('author', 'name avatarUrl role');
  const item = serializeDiscussion(doc, req.user._id, isOwner);
  if (parent) item.replies = [];
  res.status(201).json({ item });
});

/** DELETE /api/courses/:courseId/discussions/:discussionId */
export const deleteDiscussion = asyncHandler(async (req, res) => {
  const { courseId, discussionId } = req.params;
  const course = await findCourse(courseId);
  if (!mongoose.isValidObjectId(discussionId)) throw new ApiError(404, 'Message not found.');

  const doc = await Discussion.findById(discussionId);
  if (!doc || String(doc.course) !== String(course._id)) {
    throw new ApiError(404, 'Message not found.');
  }
  const isOwner = String(course.educator) === String(req.user._id);
  if (String(doc.author) !== String(req.user._id) && !isOwner) {
    throw new ApiError(403, 'You can only delete your own messages.');
  }
  if (!doc.parent) {
    await Discussion.deleteMany({ parent: doc._id });
  }
  await doc.deleteOne();
  res.json({ message: 'Message deleted.' });
});
