import mongoose from 'mongoose';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { User } from '../models/User.js';
import { Wishlist } from '../models/Wishlist.js';
import { CATEGORIES, LEVELS } from '../config/constants.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import {
  escapeRegex,
  serializeCourseDetail,
  serializeCourseSummary,
} from '../utils/serializers.js';

const MAX_LESSONS = 60;
const educatorFields = 'name role headline bio avatarUrl';

function cleanText(value, max) {
  return String(value ?? '').trim().slice(0, max);
}

function cleanUrl(value) {
  const url = String(value ?? '').trim();
  if (!url) return '';
  if (!/^https?:\/\//i.test(url) || url.length > 2000) {
    throw new ApiError(400, 'Links must be valid and start with http:// or https://.');
  }
  return url;
}

function cleanNumber(value, { min, max, label }) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new ApiError(400, `${label} must be a number between ${min} and ${max}.`);
  }
  return Math.round(number * 100) / 100;
}

function cleanLessons(value) {
  if (!Array.isArray(value)) throw new ApiError(400, 'Lessons must be a list.');
  if (value.length > MAX_LESSONS) throw new ApiError(400, `A course can have at most ${MAX_LESSONS} lessons.`);

  return value.map((lesson) => {
    if (!lesson || typeof lesson !== 'object') throw new ApiError(400, 'Each lesson must be an object.');
    const normalized = {
      title: cleanText(lesson.title, 140),
      description: cleanText(lesson.description, 2000),
      videoUrl: cleanUrl(lesson.videoUrl),
      videoFileId: cleanText(lesson.videoFileId, 200),
      thumbnailUrl: cleanUrl(lesson.thumbnailUrl),
      duration: cleanNumber(lesson.duration ?? 0, { min: 0, max: 10000, label: 'Lesson duration' }),
      isPreview: Boolean(lesson.isPreview),
    };
    if (lesson._id && mongoose.isValidObjectId(lesson._id)) normalized._id = lesson._id;
    return normalized;
  });
}

function cleanOutcomes(value) {
  if (!Array.isArray(value)) throw new ApiError(400, 'Learning outcomes must be a list.');
  return value
    .map((item) => cleanText(item, 240))
    .filter(Boolean)
    .slice(0, 12);
}

/** Copies allowed course fields from a request body onto a course document. */
function applyCourseBody(course, body) {
  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);

  if (has('title')) {
    const title = cleanText(body.title, 100);
    if (title.length < 3) throw new ApiError(400, 'Course title must be at least 3 characters.');
    course.title = title;
  }
  if (has('subtitle')) course.subtitle = cleanText(body.subtitle, 160);
  if (has('description')) course.description = String(body.description ?? '').trim().slice(0, 8000);

  if (has('category') && body.category !== undefined && body.category !== '') {
    if (!CATEGORIES.includes(body.category)) throw new ApiError(400, 'Choose a valid category.');
    course.category = body.category;
  }
  if (has('level') && body.level !== undefined && body.level !== '') {
    if (!LEVELS.includes(body.level)) throw new ApiError(400, 'Choose a valid level.');
    course.level = body.level;
  }
  if (has('thumbnailUrl')) course.thumbnailUrl = cleanUrl(body.thumbnailUrl);
  if (has('thumbnailFileId')) course.thumbnailFileId = cleanText(body.thumbnailFileId, 200);
  if (has('price')) course.price = cleanNumber(body.price ?? 0, { min: 0, max: 9999, label: 'Price' });
  if (has('lessons')) course.lessons = cleanLessons(body.lessons);
  if (has('outcomes')) course.outcomes = cleanOutcomes(body.outcomes);
}

function validateForPublish(course) {
  if (!course.title || course.title.trim().length < 3) {
    throw new ApiError(400, 'To publish, add a course title of at least 3 characters.');
  }
  if ((course.description || '').trim().length < 20) {
    throw new ApiError(400, 'To publish, write a course description of at least 20 characters.');
  }
  if (!course.thumbnailUrl) {
    throw new ApiError(400, 'To publish, add a course thumbnail.');
  }
  if (!course.lessons || course.lessons.length === 0) {
    throw new ApiError(400, 'To publish, add at least one lesson.');
  }
  course.lessons.forEach((lesson, index) => {
    if (!lesson.title || !lesson.title.trim()) {
      throw new ApiError(400, `To publish, add a title to lesson ${index + 1}.`);
    }
    if (!lesson.videoUrl) {
      throw new ApiError(400, `To publish, add a video to lesson ${index + 1}.`);
    }
    if (!(Number(lesson.duration) > 0)) {
      throw new ApiError(400, `To publish, add a duration to lesson ${index + 1}.`);
    }
  });
}

/** GET /api/courses — published courses with search, filters, sorting and paging. */
export const listCourses = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    level = '',
    price = '',
    sort = 'newest',
    page = '1',
    limit = '12',
  } = req.query;

  const filter = { status: 'published' };

  if (category && category !== 'All') filter.category = String(category);
  if (level && level !== 'All') filter.level = String(level);
  if (price === 'free') filter.price = 0;
  if (price === 'paid') filter.price = { $gt: 0 };

  const term = String(search).trim().slice(0, 80);
  if (term) {
    const rx = new RegExp(escapeRegex(term), 'i');
    const matchingEducators = await User.find({ role: 'educator', name: rx }).select('_id').lean();
    filter.$or = [
      { title: rx },
      { subtitle: rx },
      { description: rx },
      { category: rx },
      { educator: { $in: matchingEducators.map((item) => item._id) } },
    ];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    popular: { enrollmentCount: -1, createdAt: -1 },
    'price-low': { price: 1, createdAt: -1 },
    'price-high': { price: -1, createdAt: -1 },
    rating: { ratingAverage: -1, ratingCount: -1, createdAt: -1 },
  };
  const sortBy = sortMap[String(sort)] || sortMap.newest;

  const pageNumber = Math.min(Math.max(parseInt(page, 10) || 1, 1), 10000);
  const pageSize = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 48);

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .sort(sortBy)
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize)
      .populate('educator', educatorFields),
    Course.countDocuments(filter),
  ]);

  res.json({
    courses: courses.map(serializeCourseSummary),
    page: pageNumber,
    pages: Math.ceil(total / pageSize),
    total,
    limit: pageSize,
  });
});

/** GET /api/courses/:id — full detail. Locked lesson videos are withheld. */
export const getCourse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Course not found.');

  const course = await Course.findById(id).populate('educator', educatorFields);
  if (!course) throw new ApiError(404, 'Course not found.');

  let enrollment = null;
  let inWishlist = false;
  if (req.user) {
    [enrollment, inWishlist] = await Promise.all([
      Enrollment.findOne({ student: req.user._id, course: course._id }),
      Wishlist.exists({ user: req.user._id, course: course._id }).then(Boolean),
    ]);
  }
  const isOwner = Boolean(req.user && course.educator && String(course.educator._id) === String(req.user._id));
  const isEnrolled = Boolean(enrollment);

  // Drafts are private. Enrolled students keep access if a course is unpublished later.
  if (course.status !== 'published' && !isOwner && !isEnrolled) {
    throw new ApiError(404, 'Course not found.');
  }

  res.json({
    course: { ...serializeCourseDetail(course, { isOwner, isEnrolled, enrollment }), inWishlist },
  });
});

/** POST /api/courses — educators create a draft or publish immediately. */
export const createCourse = asyncHandler(async (req, res) => {
  const course = new Course({
    educator: req.user._id,
    title: '',
    status: 'draft',
  });
  course.title = cleanText(req.body.title, 100);
  applyCourseBody(course, req.body);

  const requestedStatus = req.body.status;
  if (requestedStatus !== undefined && !['draft', 'published'].includes(requestedStatus)) {
    throw new ApiError(400, 'Status must be draft or published.');
  }
  if (requestedStatus === 'published') {
    validateForPublish(course);
    course.status = 'published';
    course.publishedAt = new Date();
  }

  await course.save();
  await course.populate('educator', educatorFields);
  res.status(201).json({
    course: serializeCourseDetail(course, { isOwner: true }),
  });
});

/** PUT /api/courses/:id — owner edits the course, publishes or unpublishes it. */
export const updateCourse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Course not found.');

  const course = await Course.findById(id);
  if (!course) throw new ApiError(404, 'Course not found.');
  if (String(course.educator) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only edit your own courses.');
  }

  applyCourseBody(course, req.body);

  if (req.body.status !== undefined) {
    if (!['draft', 'published'].includes(req.body.status)) {
      throw new ApiError(400, 'Status must be draft or published.');
    }
    course.status = req.body.status;
  }

  if (course.status === 'published') {
    validateForPublish(course);
    if (!course.publishedAt) course.publishedAt = new Date();
  } else {
    course.publishedAt = null;
  }

  await course.save();
  await course.populate('educator', educatorFields);
  res.json({ course: serializeCourseDetail(course, { isOwner: true }) });
});

/** DELETE /api/courses/:id — only courses without students can be deleted. */
export const deleteCourse = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Course not found.');

  const course = await Course.findById(id);
  if (!course) throw new ApiError(404, 'Course not found.');
  if (String(course.educator) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only delete your own courses.');
  }

  const enrolled = await Enrollment.exists({ course: course._id });
  if (enrolled || course.enrollmentCount > 0) {
    throw new ApiError(400, 'This course has enrolled students. Unpublish it instead of deleting it.');
  }

  await course.deleteOne();
  res.json({ message: 'Course deleted.' });
});
