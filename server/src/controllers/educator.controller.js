import mongoose from "mongoose";
import { Course } from "../models/Course.js";
import { Enrollment } from "../models/Enrollment.js";
import { ApiError, asyncHandler } from "../utils/ApiError.js";
import { calculateProgress, serializeUser } from "../utils/serializers.js";

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Six buckets ending with the current month, oldest first. */
function lastSixMonths() {
  const buckets = [];
  const now = new Date();
  for (let offset = 5; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    buckets.push({
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: MONTH_LABELS[date.getMonth()],
      revenue: 0,
      enrollments: 0,
    });
  }
  return buckets;
}

function addToMonths(buckets, date, amount) {
  const d = new Date(date);
  const key = `${d.getFullYear()}-${d.getMonth()}`;
  const bucket = buckets.find((item) => item.key === key);
  if (bucket) {
    bucket.revenue += Number(amount) || 0;
    bucket.enrollments += 1;
  }
}

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/** GET /api/educator/overview — studio stats, monthly earnings and course list. */
export const overview = asyncHandler(async (req, res) => {
  const courses = await Course.find({ educator: req.user._id }).sort({
    createdAt: -1,
  });
  const courseIds = courses.map((course) => course._id);

  const enrollments = await Enrollment.find({ course: { $in: courseIds } })
    .sort({ enrolledAt: -1 })
    .populate("student", "name email avatarUrl")
    .populate("course", "title thumbnailUrl price lessons");

  const monthly = lastSixMonths();
  const studentIds = new Set();
  const perCourse = new Map();

  for (const course of courses) {
    perCourse.set(String(course._id), {
      revenue: 0,
      students: 0,
      progressSum: 0,
      completed: 0,
    });
  }

  let totalRevenue = 0;
  let progressSum = 0;
  let completedCount = 0;

  for (const item of enrollments) {
    if (!item.course) continue;
    const courseId = String(item.course._id);
    const stats = perCourse.get(courseId);
    const { progress } = calculateProgress(item.course, item);
    const studentId = String(item.student?._id || item.student);

    studentIds.add(studentId);
    totalRevenue += Number(item.amountPaid) || 0;
    progressSum += progress;
    if (progress === 100) completedCount += 1;
    addToMonths(monthly, item.enrolledAt, item.amountPaid);

    if (stats) {
      stats.revenue += Number(item.amountPaid) || 0;
      stats.students += 1;
      stats.progressSum += progress;
      if (progress === 100) stats.completed += 1;
    }
  }

  const totalEnrollments = enrollments.filter((item) => item.course).length;

  const courseRows = courses
    .map((course) => {
      const stats = perCourse.get(String(course._id)) || {
        revenue: 0,
        students: 0,
        progressSum: 0,
        completed: 0,
      };
      return {
        _id: String(course._id),
        title: course.title,
        thumbnailUrl: course.thumbnailUrl,
        status: course.status,
        price: course.price,
        lessonCount: course.lessons.length,
        enrollmentCount: stats.students,
        revenue: roundMoney(stats.revenue),
        avgProgress: stats.students
          ? Math.round(stats.progressSum / stats.students)
          : 0,
      };
    })
    .sort(
      (a, b) => b.revenue - a.revenue || b.enrollmentCount - a.enrollmentCount,
    );

  const recentEnrollments = enrollments
    .filter((item) => item.course)
    .slice(0, 8)
    .map((item) => ({
      _id: String(item._id),
      student: serializeUser(item.student, { includeEmail: true }),
      course: {
        _id: String(item.course._id),
        title: item.course.title,
        thumbnailUrl: item.course.thumbnailUrl || "",
      },
      amountPaid: roundMoney(item.amountPaid),
      enrolledAt: item.enrolledAt,
      progress: calculateProgress(item.course, item).progress,
    }));

  res.json({
    stats: {
      totalRevenue: roundMoney(totalRevenue),
      totalStudents: studentIds.size,
      totalEnrollments,
      totalCourses: courses.length,
      publishedCount: courses.filter((course) => course.status === "published")
        .length,
      draftCount: courses.filter((course) => course.status === "draft").length,
      avgCompletion: totalEnrollments
        ? Math.round(progressSum / totalEnrollments)
        : 0,
      completionRate: totalEnrollments
        ? Math.round((completedCount / totalEnrollments) * 100)
        : 0,
    },
    monthly: monthly.map(({ key: _key, ...rest }) => ({
      ...rest,
      revenue: roundMoney(rest.revenue),
    })),
    courses: courseRows,
    recentEnrollments,
  });
});

/** GET /api/educator/courses/:id/analytics — one course, with lesson-level detail. */
export const courseAnalytics = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id))
    throw new ApiError(404, "Course not found.");

  const course = await Course.findById(id);
  if (!course) throw new ApiError(404, "Course not found.");
  if (String(course.educator) !== String(req.user._id)) {
    throw new ApiError(403, "You can only see analytics for your own courses.");
  }

  const enrollments = await Enrollment.find({ course: course._id })
    .sort({ enrolledAt: -1 })
    .populate("student", "name email avatarUrl");

  const monthly = lastSixMonths();
  let revenue = 0;
  let progressSum = 0;
  let completedCount = 0;
  let students = 0;
  const lessonCompletions = new Map(
    course.lessons.map((lesson) => [String(lesson._id), 0]),
  );

  const studentRows = enrollments.map((item) => {
    const info = calculateProgress(course, item);
    revenue += Number(item.amountPaid) || 0;
    progressSum += info.progress;
    if (info.progress === 100) completedCount += 1;
    students += 1;
    addToMonths(monthly, item.enrolledAt, item.amountPaid);
    for (const lessonId of info.completedLessonIds) {
      if (lessonCompletions.has(lessonId)) {
        lessonCompletions.set(lessonId, lessonCompletions.get(lessonId) + 1);
      }
    }
    return {
      _id: String(item._id),
      student: serializeUser(item.student, { includeEmail: true }),
      amountPaid: roundMoney(item.amountPaid),
      enrolledAt: item.enrolledAt,
      progress: info.progress,
      completedLessons: info.completedLessonIds.length,
      completedAt: info.progress === 100 ? info.completedAt : null,
    };
  });

  const lessons = course.lessons.map((lesson, index) => {
    const completed = lessonCompletions.get(String(lesson._id)) || 0;
    return {
      _id: String(lesson._id),
      order: index + 1,
      title: lesson.title || `Lesson ${index + 1}`,
      duration: lesson.duration,
      completedBy: completed,
      completionRate: students ? Math.round((completed / students) * 100) : 0,
    };
  });

  res.json({
    course: {
      _id: String(course._id),
      title: course.title,
      thumbnailUrl: course.thumbnailUrl || "",
      status: course.status,
      price: course.price,
      lessonCount: course.lessons.length,
    },
    stats: {
      revenue: roundMoney(revenue),
      students,
      completedStudents: completedCount,
      completionRate: students
        ? Math.round((completedCount / students) * 100)
        : 0,
      avgProgress: students ? Math.round(progressSum / students) : 0,
    },
    monthly: monthly.map(({ key: _key, ...rest }) => ({
      ...rest,
      revenue: roundMoney(rest.revenue),
    })),
    lessons,
    students: studentRows,
  });
});
