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
    <article
      className={`continue-card ${finished ? "continue-card--finished" : ""}`}
    >
      <Link
        to={to}
        className="continue-card__media"
        aria-label={`Continue ${course.title}`}
      >
        <MediaImage
          src={course.thumbnailUrl}
          alt={`${course.title} thumbnail`}
          className="continue-card__img"
          width={480}
          height={270}
        />
        {finished && (
          <span className="continue-card__done">
            <CheckCircle2 size={15} aria-hidden="true" /> Completed
          </span>
        )}
      </Link>
      <div className="continue-card__body">
        <span className="continue-card__category">{course.category}</span>
        <h3>
          <Link to={to}>{course.title}</Link>
        </h3>
        {course.educator && (
          <div className="continue-card__tutor">
            <Avatar
              name={course.educator.name}
              src={course.educator.avatarUrl}
              size="xs"
            />
            <span>{course.educator.name}</span>
          </div>
        )}

        <div className="continue-card__progress">
          <div className="continue-card__progress-top">
            <span>
              {finished
                ? "All lessons complete"
                : `${completedCount} of ${total} lessons complete`}
            </span>
            <strong>{item.progress}%</strong>
          </div>
          <div className="progress">
            <span style={{ width: `${item.progress}%` }} />
          </div>
        </div>

        <div className="continue-card__foot">
          <span className="continue-card__next">
            {finished ? (
              "Revisit any lesson whenever you like."
            ) : nextLesson ? (
              <>
                Up next: <strong>{nextLesson.title || "Next lesson"}</strong>
              </>
            ) : (
              "Open the course to start."
            )}
          </span>
          <Link to={to} className="btn btn--dark btn--sm">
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
      <div className="container dashboard-page">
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
          <Link to="/courses" className="btn btn--dark">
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
              className="btn btn--dark btn--sm"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="stat-grid stat-grid--four">
              <div className="stat-card stat-card--lime">
                <span className="stat-card__icon">
                  <BookOpen size={20} aria-hidden="true" />
                </span>
                <div>
                  <span className="stat-card__label">In progress</span>
                  <strong>{activeCourses.length}</strong>
                  <small>
                    {pluralize(activeCourses.length, "course")} on the go
                  </small>
                </div>
              </div>
              <div className="stat-card stat-card--peach">
                <span className="stat-card__icon">
                  <Trophy size={20} aria-hidden="true" />
                </span>
                <div>
                  <span className="stat-card__label">Completed</span>
                  <strong>{completedCourses.length}</strong>
                  <small>
                    {pluralize(completedCourses.length, "course")} finished
                  </small>
                </div>
              </div>
              <div className="stat-card stat-card--sky">
                <span className="stat-card__icon">
                  <ListChecks size={20} aria-hidden="true" />
                </span>
                <div>
                  <span className="stat-card__label">Lessons finished</span>
                  <strong>{lessonsFinished}</strong>
                  <small>Marked complete by you</small>
                </div>
              </div>
              <div className="stat-card stat-card--sand">
                <span className="stat-card__icon">
                  <Clock3 size={20} aria-hidden="true" />
                </span>
                <div>
                  <span className="stat-card__label">
                    Lesson time completed
                  </span>
                  <strong>{formatDuration(minutesLearned)}</strong>
                  <small>Based on lesson durations</small>
                </div>
              </div>
            </div>

            {enrollments.length === 0 ? (
              <div className="empty-card empty-card--wide">
                <span className="empty-card__icon">
                  <BookOpen size={26} aria-hidden="true" />
                </span>
                <h3>Your first course is waiting.</h3>
                <p>
                  Browse the catalog, preview a lesson for free, and enroll in
                  something that sparks your interest.
                </p>
                <Link to="/courses" className="btn btn--dark">
                  Explore courses <ArrowRight size={17} aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <>
                {latest && (
                  <section className="dash-section" id="courses">
                    <div className="section-head section-head--compact">
                      <div>
                        <span className="eyebrow">Jump back in</span>
                        <h2>Pick up where you left off.</h2>
                      </div>
                      <Link to="/courses" className="text-link">
                        Browse more courses{" "}
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                    <ContinueCard
                      item={latest}
                      finished={latest.progress === 100}
                    />
                  </section>
                )}

                {activeCourses.length > 1 && (
                  <section className="dash-section">
                    <div className="section-head section-head--compact">
                      <div>
                        <span className="eyebrow">In progress</span>
                        <h2>Keep going.</h2>
                      </div>
                    </div>
                    <div className="continue-grid">
                      {activeCourses
                        .filter((item) => item._id !== latest?._id)
                        .map((item) => (
                          <ContinueCard key={item._id} item={item} />
                        ))}
                    </div>
                  </section>
                )}

                {completedCourses.length > 0 && (
                  <section className="dash-section">
                    <div className="section-head section-head--compact">
                      <div>
                        <span className="eyebrow">Finished</span>
                        <h2>Courses you completed.</h2>
                      </div>
                    </div>
                    <div className="continue-grid">
                      {completedCourses.map((item) => (
                        <ContinueCard key={item._id} item={item} finished />
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}

            {suggestions.length > 0 && (
              <section className="dash-section">
                <div className="section-head section-head--compact">
                  <div>
                    <span className="eyebrow">Recommended next</span>
                    <h2>Worth a look.</h2>
                  </div>
                  <Link to="/courses" className="text-link">
                    See all courses <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
                <div className="course-grid">
                  {suggestions.map((course) => (
                    <CourseCard key={course._id} course={course} />
                  ))}
                </div>
              </section>
            )}

            <section className="dash-section" id="wishlist">
              <div className="section-head section-head--compact">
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
                <div className="course-grid">
                  {wishlist.map((course) => (
                    <CourseCard key={course._id} course={course} />
                  ))}
                </div>
              )}
            </section>

            {certificates.length > 0 && (
              <section className="dash-section" id="certificates">
                <div className="section-head section-head--compact">
                  <div>
                    <span className="eyebrow">Achievements</span>
                    <h2>Your certificates.</h2>
                  </div>
                </div>
                <div className="extra-list">
                  {certificates.map((item) => (
                    <div className="cert-row" key={item.code}>
                      <div className="cert-row__title">
                        <Award size={20} aria-hidden="true" />
                        <div>
                          {item.course.title}
                          <small>{item.code}</small>
                        </div>
                      </div>
                      <Link
                        to={`/certificate/${item.course._id}`}
                        className="btn btn--dark btn--sm"
                      >
                        Open certificate{" "}
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
