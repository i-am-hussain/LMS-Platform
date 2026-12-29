import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Clock3,
  ListChecks,
  PlayCircle,
  Plus,
  Trophy,
} from "lucide-react";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import Avatar from "../components/Avatar.jsx";
import CourseCard from "../components/CourseCard.jsx";
import MediaImage from "../components/MediaImage.jsx";
import WorkspaceShell from "../components/WorkspaceShell.jsx";
import { PageLoader } from "../components/Spinner.jsx";
import { firstName, formatDuration, pluralize } from "../utils/format.js";

const cardGrid = "grid grid-cols-1 gap-5 min-[720px]:grid-cols-2 min-[1024px]:grid-cols-3";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function nextLessonFor(item) {
  const completed = new Set(item.completedLessonIds || []);
  const lessons = item.course.lessons || [];
  if (lessons.length === 0) return null;
  const last = lessons.find((lesson) => lesson._id === item.lastLessonId);
  if (last && !completed.has(last._id)) return last;
  return (
    lessons.find((lesson) => !completed.has(lesson._id)) ||
    last ||
    lessons[lessons.length - 1]
  );
}

function ContinueCard({ item, finished = false }) {
  const { course } = item;
  const nextLesson = nextLessonFor(item);
  const total = course.lessons?.length || course.lessonCount || 0;
  const completedCount = item.completedLessonIds?.length || 0;
  const to = nextLesson
    ? `/learn/${course._id}?lesson=${nextLesson._id}`
    : `/learn/${course._id}`;

  return (
    <article className="grid grid-cols-1 overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--shadow-sm)] min-[721px]:grid-cols-[260px_minmax(0,1fr)]">
      <Link
        to={to}
        className="relative block aspect-video overflow-hidden bg-[#dbe4f5] min-[721px]:aspect-auto min-[721px]:min-h-[200px] dark:bg-surface-soft"
        aria-label={`Continue ${course.title}`}
      >
        <MediaImage
          src={course.thumbnailUrl}
          alt={`${course.title} thumbnail`}
          className="size-full object-cover"
          width={480}
          height={270}
        />
        {finished && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-lime px-2.5 py-1 text-[0.66rem] font-bold text-[#273c0a]">
            <CheckCircle2 size={15} aria-hidden="true" /> Completed
          </span>
        )}
      </Link>
      <div className="flex min-w-0 flex-col p-4 sm:p-5">
        <span className="text-[0.66rem] font-bold uppercase tracking-[0.06em] text-primary-dark">{course.category}</span>
        <h3 className="mb-1 mt-1.5 font-heading text-[1.15rem] font-bold leading-tight tracking-[-0.02em] text-ink">
          <Link to={to} className="hover:text-primary-dark">{course.title}</Link>
        </h3>
        {course.educator && (
          <div className="mt-1.5 flex items-center gap-2 text-[0.76rem] text-muted">
            <Avatar name={course.educator.name} src={course.educator.avatarUrl} size="xs" />
            <span className="truncate">{course.educator.name}</span>
          </div>
        )}

        <div className="mt-4">
          <div className="mb-2 flex justify-between gap-2.5 text-[0.76rem] text-muted">
            <span>
              {finished
                ? "All lessons complete"
                : `${completedCount} of ${total} lessons complete`}
            </span>
            <strong className="text-ink">{item.progress}%</strong>
          </div>
          <div className="progress">
            <span style={{ width: `${item.progress}%` }} />
          </div>
        </div>

        <div className="mt-4 flex flex-col items-start gap-3 border-t border-line-2 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[0.76rem] leading-[1.5] text-muted">
            {finished ? (
              "Revisit any lesson whenever you like."
            ) : nextLesson ? (
              <>
                Up next: <strong className="text-ink">{nextLesson.title || "Next lesson"}</strong>
              </>
            ) : (
              "Open the course to start."
            )}
          </span>
          <Link to={to} className="btn btn-primary btn-sm w-full sm:w-auto">
            <PlayCircle size={16} aria-hidden="true" />
            {finished
              ? "Review course"
              : item.progress > 0
                ? "Continue learning"
                : "Start learning"}
          </Link>
        </div>
      </div>
    </article>
  );
}

function StatCard({ tone, icon: Icon, label, value, note }) {
  return (
    <div className="stat-card">
      <span className={`stat-icon ${tone}`}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <span className="stat-label">{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    Promise.all([
      api("/enrollments/mine"),
      api("/courses?sort=popular&limit=3").catch(() => ({ courses: [] })),
      api("/wishlist").catch(() => ({ courses: [] })),
      api("/certificates/mine").catch(() => ({ certificates: [] })),
    ])
      .then(([mine, courses, saved, certs]) => {
        if (!active) return;
        setEnrollments(mine.enrollments || []);
        setRecommended(courses.courses || []);
        setWishlist(saved.courses || []);
        setCertificates(certs.certificates || []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load your courses.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const activeCourses = enrollments.filter((item) => item.progress < 100);
  const completedCourses = enrollments.filter((item) => item.progress === 100);
  const enrolledIds = new Set(enrollments.map((item) => item.course._id));
  const suggestions = recommended
    .filter((course) => !enrolledIds.has(course._id))
    .slice(0, 3);
  const lessonsFinished = enrollments.reduce(
    (sum, item) => sum + (item.completedLessonIds?.length || 0),
    0,
  );
  const minutesLearned = enrollments.reduce((sum, item) => {
    const done = new Set(item.completedLessonIds || []);
    return (
      sum +
      (item.course.lessons || [])
        .filter((lesson) => done.has(lesson._id))
        .reduce((total, lesson) => total + (Number(lesson.duration) || 0), 0)
    );
  }, 0);
  const latest = activeCourses[0] || completedCourses[0];

  return (
    <WorkspaceShell role="student" title="My learning">
      <header className="page-head">
        <div>
          <span className="eyebrow">My learning</span>
          <h1>
            {greeting()}, {firstName(user?.name)}.
          </h1>
          <p>
            {activeCourses.length > 0
              ? "Your next lesson is ready when you are."
              : enrollments.length > 0
                ? "You finished every course on your shelf. Time for a new one?"
                : "Your learning shelf is ready for its first course."}
          </p>
        </div>
        <Link to="/courses" className="btn btn-primary max-sm:w-full">
          <Plus size={17} aria-hidden="true" /> Find a new course
        </Link>
      </header>

      {loading && <PageLoader label="Loading your learning…" />}

      {!loading && error && (
        <div className="inline-error">
          <div>
            <strong>Your courses could not load.</strong>
            <p>{error}</p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Try again
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="stat-grid">
            <StatCard
              tone="bg-primary-soft text-primary"
              icon={BookOpen}
              label="In progress"
              value={activeCourses.length}
              note={`${pluralize(activeCourses.length, "course")} on the go`}
            />
            <StatCard
              tone="bg-success-soft text-success"
              icon={Trophy}
              label="Completed"
              value={completedCourses.length}
              note={`${pluralize(completedCourses.length, "course")} finished`}
            />
            <StatCard
              tone="bg-[#fef3e2] text-[#b45309] dark:bg-[#3a2a1e] dark:text-[#fcd34d]"
              icon={ListChecks}
              label="Lessons finished"
              value={lessonsFinished}
              note="Marked complete by you"
            />
            <StatCard
              tone="bg-[#f3e8ff] text-[#7e22ce] dark:bg-[#2a2148] dark:text-[#c4b5fd]"
              icon={Clock3}
              label="Lesson time completed"
              value={formatDuration(minutesLearned)}
              note="Based on lesson durations"
            />
          </div>

          {enrollments.length === 0 ? (
            <div className="empty-card mt-7 py-14">
              <span className="empty-icon">
                <BookOpen size={26} aria-hidden="true" />
              </span>
              <h3>Your first course is waiting.</h3>
              <p>
                Browse the catalog, preview a lesson for free, and enroll in
                something that sparks your interest.
              </p>
              <Link to="/courses" className="btn btn-primary mt-2">
                Explore courses <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <>
              {latest && (
                <section className="mt-9" id="courses">
                  <div className="section-head">
                    <div>
                      <span className="eyebrow">Jump back in</span>
                      <h2>Pick up where you left off.</h2>
                    </div>
                    <Link to="/courses" className="text-link">
                      Browse more courses <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                  <ContinueCard item={latest} finished={latest.progress === 100} />
                </section>
              )}

              {activeCourses.length > 1 && (
                <section className="mt-9">
                  <div className="section-head">
                    <div>
                      <span className="eyebrow">In progress</span>
                      <h2>Keep going.</h2>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    {activeCourses
                      .filter((item) => item._id !== latest?._id)
                      .map((item) => (
                        <ContinueCard key={item._id} item={item} />
                      ))}
                  </div>
                </section>
              )}

              {completedCourses.length > 0 && (
                <section className="mt-9">
                  <div className="section-head">
                    <div>
                      <span className="eyebrow">Finished</span>
                      <h2>Courses you completed.</h2>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    {completedCourses.map((item) => (
                      <ContinueCard key={item._id} item={item} finished />
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {suggestions.length > 0 && (
            <section className="mt-9">
              <div className="section-head">
                <div>
                  <span className="eyebrow">Recommended next</span>
                  <h2>Worth a look.</h2>
                </div>
                <Link to="/courses" className="text-link">
                  See all courses <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
              <div className={cardGrid}>
                {suggestions.map((course) => (
                  <CourseCard key={course._id} course={course} />
                ))}
              </div>
            </section>
          )}

          <section className="mt-9" id="wishlist">
            <div className="section-head">
              <div>
                <span className="eyebrow">Wishlist</span>
                <h2>Saved for later.</h2>
              </div>
              <Link to="/courses" className="text-link">
                Find more courses <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            {wishlist.length === 0 ? (
              <div className="mini-empty">
                <Bookmark size={18} aria-hidden="true" />
                <p>
                  No saved courses yet. Press “Save to wishlist” on any course
                  page to keep it here.
                </p>
              </div>
            ) : (
              <div className={cardGrid}>
                {wishlist.map((course) => (
                  <CourseCard key={course._id} course={course} />
                ))}
              </div>
            )}
          </section>

          {certificates.length > 0 && (
            <section className="mt-9" id="certificates">
              <div className="section-head">
                <div>
                  <span className="eyebrow">Achievements</span>
                  <h2>Your certificates.</h2>
                </div>
              </div>
              <div className="flex flex-col gap-2.5">
                {certificates.map((item) => (
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4"
                    key={item.code}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Award size={20} aria-hidden="true" className="flex-none text-primary" />
                      <div className="min-w-0">
                        <span className="block truncate text-[0.88rem] font-semibold text-ink">{item.course.title}</span>
                        <small className="block text-[0.72rem] text-muted">{item.code}</small>
                      </div>
                    </div>
                    <Link to={`/certificate/${item.course._id}`} className="btn btn-primary btn-sm">
                      Open certificate <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </WorkspaceShell>
  );
}
