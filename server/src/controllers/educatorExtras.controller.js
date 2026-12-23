import mongoose from 'mongoose';
import { Course } from '../models/Course.js';
import { Coupon } from '../models/Coupon.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

function serializeCoupon(coupon) {
  return {
    _id: String(coupon._id),
    code: coupon.code,
    percentOff: coupon.percentOff,
    maxUses: coupon.maxUses,
    usedCount: coupon.usedCount,
    active: coupon.active,
    expiresAt: coupon.expiresAt,
    createdAt: coupon.createdAt,
  };
}

async function ownedCourse(req) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Course not found.');
  const course = await Course.findById(id);
  if (!course) throw new ApiError(404, 'Course not found.');
  if (String(course.educator) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only manage coupons for your own courses.');
  }
  return course;
}

/** GET /api/educator/courses/:id/coupons */
export const listCoupons = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req);
  const coupons = await Coupon.find({ course: course._id }).sort({ createdAt: -1 });
  res.json({ coupons: coupons.map(serializeCoupon) });
});

/** POST /api/educator/courses/:id/coupons */
export const createCoupon = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req);
  const code = String(req.body.code ?? '').trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
    throw new ApiError(400, 'Use 3 to 30 letters, numbers, dashes or underscores for the code.');
  }
  const percentOff = Math.round(Number(req.body.percentOff));
  if (!Number.isFinite(percentOff) || percentOff < 1 || percentOff > 100) {
    throw new ApiError(400, 'Discount must be between 1 and 100 percent.');
  }
  const maxUses = Math.max(0, Math.min(100000, Math.round(Number(req.body.maxUses) || 0)));
  let expiresAt = null;
  if (req.body.expiresAt) {
    const date = new Date(req.body.expiresAt);
    if (Number.isNaN(date.getTime())) throw new ApiError(400, 'Enter a valid expiry date.');
    expiresAt = date;
  }

  const existing = await Coupon.findOne({ course: course._id, code });
  if (existing) throw new ApiError(409, 'That coupon code already exists for this course.');

  const coupon = await Coupon.create({
    course: course._id,
    code,
    percentOff,
    maxUses,
    expiresAt,
  });
  res.status(201).json({ coupon: serializeCoupon(coupon) });
});

/** PATCH /api/educator/courses/:id/coupons/:couponId — pause or resume a coupon. */
export const toggleCoupon = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req);
  const coupon = await Coupon.findOne({ _id: req.params.couponId, course: course._id });
  if (!coupon) throw new ApiError(404, 'Coupon not found.');
  coupon.active = !coupon.active;
  await coupon.save();
  res.json({ coupon: serializeCoupon(coupon) });
});

/** DELETE /api/educator/courses/:id/coupons/:couponId */
export const deleteCoupon = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req);
  const coupon = await Coupon.findOne({ _id: req.params.couponId, course: course._id });
  if (!coupon) throw new ApiError(404, 'Coupon not found.');
  await coupon.deleteOne();
  res.json({ message: 'Coupon deleted.' });
});
