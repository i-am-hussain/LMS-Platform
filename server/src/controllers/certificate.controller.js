import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { calculateProgress, courseDuration, serializeUser } from '../utils/serializers.js';

const educatorFields = 'name headline avatarUrl';

function generateCertificateCode() {
  const part = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `FORMA-${part.slice(0, 4)}-${part.slice(4)}`;
}

/** Makes sure a completed enrollment has a certificate code. */
export async function ensureCertificate(enrollment) {
  if (enrollment.certificateCode) return enrollment.certificateCode;
  enrollment.certificateCode = generateCertificateCode();
  enrollment.certificateIssuedAt = new Date();
  await enrollment.save();
  return enrollment.certificateCode;
}

function serializeCertificate(enrollment, course) {
  const educator = course.educator && course.educator.name ? course.educator : null;
  return {
    code: enrollment.certificateCode,
    issuedAt: enrollment.certificateIssuedAt || enrollment.completedAt || enrollment.lastAccessedAt || enrollment.enrolledAt,
    completedAt: enrollment.completedAt || enrollment.lastAccessedAt || enrollment.enrolledAt,
    student: {
      name: enrollment.student?.name || 'Forma learner',
      email: enrollment.student?.email || undefined,
    },
    course: {
      _id: String(course._id),
      title: course.title,
      category: course.category,
      level: course.level,
      lessonCount: course.lessons.length,
      totalDuration: courseDuration(course),
      educator: educator ? serializeUser(educator) : null,
    },
  };
}

/** GET /api/certificates/mine — every completed course with its certificate. */
export const myCertificates = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .sort({ completedAt: -1 })
    .populate({ path: 'course', populate: { path: 'educator', select: educatorFields } })
    .populate('student', 'name email');

  const certificates = [];
  for (const enrollment of enrollments) {
    if (!enrollment.course) continue;
    const { progress } = calculateProgress(enrollment.course, enrollment);
    if (progress !== 100) continue;
    await ensureCertificate(enrollment);
    certificates.push(serializeCertificate(enrollment, enrollment.course));
  }
  res.json({ certificates });
});

/** GET /api/certificates/:courseId — one certificate for the signed-in student. */
export const getCertificate = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  if (!mongoose.isValidObjectId(courseId)) throw new ApiError(404, 'Certificate not found.');

  const [course, enrollment] = await Promise.all([
    Course.findById(courseId).populate('educator', educatorFields),
    Enrollment.findOne({ student: req.user._id, course: courseId }).populate('student', 'name email'),
  ]);
  if (!course || !enrollment) throw new ApiError(404, 'Certificate not found.');
  const { progress } = calculateProgress(course, enrollment);
  if (progress !== 100) throw new ApiError(400, 'Complete every lesson to earn your certificate.');

  await ensureCertificate(enrollment);
  res.json({ certificate: serializeCertificate(enrollment, course) });
});

/** GET /api/certificates/verify/:code — public certificate check. */
export const verifyCertificate = asyncHandler(async (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const enrollment = await Enrollment.findOne({ certificateCode: code })
    .populate('student', 'name')
    .populate({ path: 'course', populate: { path: 'educator', select: educatorFields } });
  if (!enrollment || !enrollment.course) throw new ApiError(404, 'No certificate matches that code.');
  const { progress } = calculateProgress(enrollment.course, enrollment);
  if (progress !== 100) throw new ApiError(404, 'No certificate matches that code.');
  res.json({ certificate: serializeCertificate(enrollment, enrollment.course) });
});
