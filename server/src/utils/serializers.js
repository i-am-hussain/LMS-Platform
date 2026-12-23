/** Shared helpers that shape API responses and calculate course progress. */

export function serializeUser(user, { includeEmail = false } = {}) {
  if (!user) return null;
  const obj = typeof user.toObject === 'function' ? user.toObject() : user;
  const out = {
    _id: String(obj._id),
    name: obj.name,
    role: obj.role,
    headline: obj.headline || '',
    bio: obj.bio || '',
    avatarUrl: obj.avatarUrl || '',
    createdAt: obj.createdAt,
  };
  if (includeEmail) out.email = obj.email;
  return out;
}

export function courseDuration(course) {
  return (course.lessons || []).reduce((sum, lesson) => sum + (Number(lesson.duration) || 0), 0);
}

/** Course shape for cards and lists. Never includes lesson video URLs. */
export function serializeCourseSummary(course) {
  const obj = typeof course.toObject === 'function' ? course.toObject() : course;
  const lessons = obj.lessons || [];
  return {
    _id: String(obj._id),
    title: obj.title,
    subtitle: obj.subtitle || '',
    description: obj.description || '',
    category: obj.category,
    level: obj.level,
    thumbnailUrl: obj.thumbnailUrl || '',
    price: Number(obj.price) || 0,
    status: obj.status,
    lessonCount: lessons.length,
    previewLessonCount: lessons.filter((lesson) => lesson.isPreview).length,
    totalDuration: courseDuration(obj),
    enrollmentCount: obj.enrollmentCount || 0,
    ratingAverage: Number(obj.ratingAverage) || 0,
    ratingCount: Number(obj.ratingCount) || 0,
    outcomes: obj.outcomes || [],
    educator: obj.educator && obj.educator.name ? serializeUser(obj.educator) : obj.educator || null,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    publishedAt: obj.publishedAt || null,
  };
}

/** Add lesson outlines (no video URLs) for dashboards. */
export function serializeCourseOutline(course) {
  const obj = typeof course.toObject === 'function' ? course.toObject() : course;
  return {
    ...serializeCourseSummary(obj),
    lessons: (obj.lessons || []).map((lesson) => ({
      _id: String(lesson._id),
      title: lesson.title,
      duration: Number(lesson.duration) || 0,
      isPreview: Boolean(lesson.isPreview),
    })),
  };
}

/**
 * Course shape for the detail and learning pages.
 * Locked lessons never receive their video URL.
 */
export function serializeCourseDetail(course, { isOwner = false, isEnrolled = false, enrollment = null } = {}) {
  const base = serializeCourseSummary(course);
  const obj = typeof course.toObject === 'function' ? course.toObject() : course;
  return {
    ...base,
    access: { isOwner, isEnrolled },
    lessons: (obj.lessons || []).map((lesson) => {
      const unlocked = isOwner || isEnrolled || Boolean(lesson.isPreview);
      return {
        _id: String(lesson._id),
        title: lesson.title,
        description: lesson.description || '',
        duration: Number(lesson.duration) || 0,
        isPreview: Boolean(lesson.isPreview),
        thumbnailUrl: lesson.thumbnailUrl || '',
        locked: !unlocked,
        ...(unlocked ? { videoUrl: lesson.videoUrl || '' } : {}),
        ...(isOwner ? { videoFileId: lesson.videoFileId || '' } : {}),
      };
    }),
    ...(isOwner ? { thumbnailFileId: obj.thumbnailFileId || '' } : {}),
    ...(enrollment ? { enrollment: buildEnrollmentInfo(course, enrollment) } : {}),
  };
}

/** Progress of one enrollment against the current lesson list. */
export function calculateProgress(course, enrollment) {
  const lessons = course.lessons || [];
  const validIds = new Set(lessons.map((lesson) => String(lesson._id)));
  const completedIds = [];
  for (const item of enrollment.completedLessons || []) {
    const id = String(item.lessonId || item);
    if (validIds.has(id) && !completedIds.includes(id)) completedIds.push(id);
  }
  const totalLessons = lessons.length;
  const completedCount = completedIds.length;
  const progress = totalLessons ? Math.round((completedCount / totalLessons) * 100) : 0;
  return { completedLessonIds: completedIds, completedCount, totalLessons, progress };
}

export function buildEnrollmentInfo(course, enrollment) {
  const { completedLessonIds, progress } = calculateProgress(course, enrollment);
  return {
    _id: String(enrollment._id),
    progress,
    completedLessonIds,
    lastLessonId: enrollment.lastLessonId ? String(enrollment.lastLessonId) : null,
    amountPaid: Number(enrollment.amountPaid) || 0,
    paymentMethod: enrollment.paymentMethod,
    enrolledAt: enrollment.enrolledAt,
    completedAt: progress === 100 ? enrollment.completedAt || enrollment.lastAccessedAt || enrollment.enrolledAt : null,
  };
}

export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
