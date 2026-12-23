import mongoose from 'mongoose';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { Coupon } from '../models/Coupon.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { ensureCertificate } from './certificate.controller.js';
import {
  buildEnrollmentInfo,
  calculateProgress,
  serializeCourseOutline,
} from '../utils/serializers.js';

const educatorFields = 'name role headline bio avatarUrl';

async function validateCouponFor(course, rawCode) {
  const code = String(rawCode ?? '').trim().toUpperCase();
  if (!code) throw new ApiError(400, 'Enter a coupon code.');
  const coupon = await Coupon.findOne({ course: course._id, code });
  if (!coupon || !coupon.active) throw new ApiError(400, 'This coupon code is not valid.');
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    throw new ApiError(400, 'This coupon code has expired.');
  }
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    throw new ApiError(400, 'This coupon has reached its usage limit.');
  }
  return coupon;
}

/** POST /api/enrollments/coupon — check a coupon before checkout. */
export const checkCoupon = asyncHandler(async (req, res) => {
  const courseId = req.body.courseId;
  if (!mongoose.isValidObjectId(courseId)) throw new ApiError(404, 'Course not found.');
  const course = await Course.findById(courseId);
  if (!course || course.status !== 'published') throw new ApiError(404, 'Course not found.');
  const coupon = await validateCouponFor(course, req.body.code);
  const price = Math.max(0, Math.round((Number(course.price) || 0) * 100) / 100);
  const finalPrice = Math.round(price * (100 - coupon.percentOff)) / 100;
  res.json({
    coupon: { code: coupon.code, percentOff: coupon.percentOff },
    price,
    finalPrice,
  });
});

/**
 * POST /api/enrollments
 * Free courses enroll directly. Paid courses use the clearly labeled demo
 * checkout: the price is recorded for educator earnings, but no real payment
 * is processed. Replace this handler with a payment provider webhook to charge.
 */
export const enroll = asyncHandler(async (req, res) => {
  const courseId = req.body.courseId;
  if (!mongoose.isValidObjectId(courseId)) throw new ApiError(404, 'Course not found.');

  const course = await Course.findById(courseId);
  if (!course || course.status !== 'published') {
    throw new ApiError(404, 'This course is not open for enrollment.');
  }
  if (String(course.educator) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot enroll in your own course.');
  }

  const existing = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (existing) throw new ApiError(409, 'You are already enrolled in this course.');

  const basePrice = Math.max(0, Math.round((Number(course.price) || 0) * 100) / 100);
  let amountPaid = basePrice;
  let coupon = null;
  const rawCode = String(req.body.couponCode ?? '').trim().toUpperCase();
  if (rawCode) {
    coupon = await validateCouponFor(course, rawCode);
    amountPaid = Math.round(basePrice * (100 - coupon.percentOff)) / 100;
  }
  if (coupon && coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    throw new ApiError(400, 'This coupon has reached its usage limit.');
  }

  let enrollment;
  try {
    enrollment = await Enrollment.create({
      student: req.user._id,
      course: course._id,
      amountPaid,
      paymentMethod: amountPaid > 0 ? 'demo' : 'free',
      couponCode: coupon ? coupon.code : '',
      lastLessonId: course.lessons[0]?._id || null,
    });
  } catch (error) {
    if (error.code === 11000) throw new ApiError(409, 'You are already enrolled in this course.');
    throw error;
  }

  await Course.updateOne({ _id: course._id }, { $inc: { enrollmentCount: 1 } });
  if (coupon) {
    await Coupon.updateOne({ _id: coupon._id }, { $inc: { usedCount: 1 } });
  }

  res.status(201).json({
    message: amountPaid > 0 ? 'Demo payment recorded. You are enrolled.' : 'You are enrolled.',
    enrollment: buildEnrollmentInfo(course, enrollment),
  });
});

/** GET /api/enrollments/mine — the student's courses with progress. */
export const myEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .sort({ lastAccessedAt: -1, enrolledAt: -1 })
    .populate({
      path: 'course',
      populate: { path: 'educator', select: educatorFields },
    });

  const items = enrollments
    .filter((item) => item.course)
    .map((item) => ({
      ...buildEnrollmentInfo(item.course, item),
      course: serializeCourseOutline(item.course),
    }));

  res.json({ enrollments: items });
});

/**
 * PATCH /api/enrollments/:courseId/progress
 * Body: { lessonId, completed?: boolean }
 * Marks a lesson complete/incomplete when `completed` is a boolean.
 * Always remembers the last lesson the student opened.
 */
export const updateProgress = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const { lessonId, completed } = req.body;

  if (!mongoose.isValidObjectId(courseId)) throw new ApiError(404, 'Course not found.');
  if (!mongoose.isValidObjectId(lessonId)) throw new ApiError(400, 'A valid lesson is required.');

  const [course, enrollment] = await Promise.all([
    Course.findById(courseId),
    Enrollment.findOne({ student: req.user._id, course: courseId }),
  ]);
  if (!course) throw new ApiError(404, 'Course not found.');
  if (!enrollment) throw new ApiError(403, 'Enroll in this course to track your progress.');

  const lesson = course.lessons.id(lessonId);
  if (!lesson) throw new ApiError(404, 'Lesson not found in this course.');

  if (typeof completed === 'boolean') {
    const index = enrollment.completedLessons.findIndex(
      (item) => String(item.lessonId) === String(lesson._id)
    );
    if (completed && index === -1) {
      enrollment.completedLessons.push({ lessonId: lesson._id, completedAt: new Date() });
    } else if (!completed && index !== -1) {
      enrollment.completedLessons.splice(index, 1);
    }
  }

  enrollment.lastLessonId = lesson._id;
  enrollment.lastAccessedAt = new Date();

  const { progress } = calculateProgress(course, enrollment);
  if (progress === 100) {
    if (!enrollment.completedAt) enrollment.completedAt = new Date();
  } else {
    enrollment.completedAt = null;
  }

  await enrollment.save();
  if (progress === 100) await ensureCertificate(enrollment);
  res.json({ enrollment: buildEnrollmentInfo(course, enrollment) });
});
