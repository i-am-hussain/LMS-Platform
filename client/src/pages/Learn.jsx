import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  Circle,
  Clock3,
  Info,
  ListChecks,
  Lock,
  PartyPopper,
  PlayCircle,
  RotateCcw,
  Save,
} from "lucide-react";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import VideoPlayer from "../components/VideoPlayer.jsx";
import { PageLoader } from "../components/Spinner.jsx";
import { formatDuration } from "../utils/format.js";

export default function Learn() {
  const { courseId } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [noteText, setNoteText] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);
  const [quizData, setQuizData] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [quizSaving, setQuizSaving] = useState(false);
  const playerTopRef = useRef(null);
  const playerRef = useRef(null);
  const requestedLessonId = searchParams.get("lesson");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api(`/courses/${courseId}`)
      .then((data) => {
        if (active) setCourse(data.course);
      })
      .catch((err) => {
        if (active) {
          setCourse(null);
          setError(err.message || "Could not load this course.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseId, user?._id, reloadKey]);

  const isEnrolled = Boolean(course?.access?.isEnrolled);
  const isOwner = Boolean(course?.access?.isOwner);
  const enrollment = course?.enrollment || null;
  const completedSet = new Set(enrollment?.completedLessonIds || []);
  const unlocked = (course?.lessons || []).filter(
    (lesson) => !lesson.locked && lesson.videoUrl,
  );
  const requestedLesson = (course?.lessons || []).find(
    (lesson) => lesson._id === requestedLessonId && !lesson.locked,
  );
  const activeLesson =
    requestedLesson ||
    unlocked.find((lesson) => lesson._id === enrollment?.lastLessonId) ||
    unlocked[0] ||
    null;
  const activeId = activeLesson?._id;
  const activeOrder = activeLesson
    ? (course?.lessons || []).findIndex((lesson) => lesson._id === activeId)
    : -1;
  const unlockedIndex = unlocked.findIndex((lesson) => lesson._id === activeId);
  const previousLesson = unlockedIndex > 0 ? unlocked[unlockedIndex - 1] : null;
  const nextLesson =
    unlockedIndex >= 0 && unlockedIndex < unlocked.length - 1
      ? unlocked[unlockedIndex + 1]
      : null;
  const totalLessons = course?.lessons?.length || 0;
  const completedCount = completedSet.size;
  const progress = enrollment?.progress || 0;

  // Remember the last lesson a student opened (without touching completion state).
  useEffect(() => {
    if (!isEnrolled || !activeId || !courseId) return undefined;
    if (course?.enrollment?.lastLessonId === activeId) return undefined;

    let cancelled = false;
    api(`/enrollments/${courseId}/progress`, {
      method: "PATCH",
      body: { lessonId: activeId },
    })
      .then((data) => {
        if (cancelled) return;
        setCourse((prev) =>
          prev && prev.enrollment
            ? {
                ...prev,
                enrollment: {
                  ...prev.enrollment,
                  lastLessonId: data.enrollment.lastLessonId,
                },
              }
            : prev,
        );
      })
      .catch(() => {
        // Remembering the last lesson is a convenience. A failure should not interrupt learning.
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, isEnrolled, courseId]);

  const bookmarked = Boolean(
    activeId && bookmarks.some((item) => item.lessonId === activeId),
  );

  // Notes and bookmarks for this course.
  useEffect(() => {
    if (!isEnrolled || !courseId) return undefined;
    let active = true;
    api(`/notes?courseId=${courseId}`)
      .then((data) => {
        if (!active) return;
        setNotes(data.notes || []);
        setBookmarks(data.bookmarks || []);
      })
      .catch(() => {
        // Notes are optional for learning. Ignore load errors.
      });
    return () => {
      active = false;
    };
  }, [isEnrolled, courseId]);

  // Quiz for this course.
  useEffect(() => {
    if (!isEnrolled || !courseId) return undefined;
    let active = true;
    api(`/courses/${courseId}/quiz`)
      .then((data) => {
        if (active) setQuizData(data);
      })
      .catch(() => {
        if (active) setQuizData(null);
      });
    return () => {
      active = false;
    };
  }, [isEnrolled, courseId]);

  useEffect(() => {
    const note = notes.find((item) => item.lessonId === activeId);
    setNoteText(note?.body || "");
  }, [activeId, notes]);

  if (loading) return <PageLoader label="Opening your lesson…" />;

  if (error) {
    return (
      <div className="container state-box">
        <span className="empty-card__icon">
          <Lock size={25} aria-hidden="true" />
        </span>
        <h1>This lesson is not available.</h1>
        <p>{error}</p>
        <div className="state-box__actions">
          <Link to={`/courses/${courseId}`} className="btn btn--dark">
            Back to course
          </Link>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!course) return null;

  if (!isEnrolled && !isOwner) {
    return <Navigate to={`/courses/${courseId}`} replace />;
  }

  const selectLesson = (lessonId) => {
    if (lessonId === activeId) return;
    setSearchParams(
      { lesson: lessonId },
      { replace: true, preventScrollReset: true },
    );
    if (window.innerWidth < 1024) {
      window.setTimeout(
        () =>
          (playerRef.current || playerTopRef.current)?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          }),
        50,
      );
    }
  };

  const toggleComplete = async () => {
    if (!isEnrolled || !activeLesson || saving) return;
    const willComplete = !completedSet.has(activeId);
    setSaving(true);
    try {
      const data = await api(`/enrollments/${courseId}/progress`, {
        method: "PATCH",
        body: { lessonId: activeId, completed: willComplete },
      });
      setCourse((prev) =>
        prev
          ? {
              ...prev,
              enrollment: { ...(prev.enrollment || {}), ...data.enrollment },
            }
          : prev,
      );
      toast.success(
        willComplete
          ? "Lesson marked complete."
          : "Lesson marked as not complete.",
      );
    } catch (err) {
      toast.error(err.message || "Could not save your progress.");
    } finally {
      setSaving(false);
    }
  };

  const saveNote = async () => {
    if (!isEnrolled || !activeId || noteSaving) return;
    setNoteSaving(true);
    try {
      const data = await api("/notes", {
        method: "PUT",
        body: { courseId: course._id, lessonId: activeId, body: noteText },
      });
      setNotes((current) => {
        const others = current.filter((item) => item.lessonId !== activeId);
        return data.note ? [data.note, ...others] : others;
      });
      toast.success(data.note ? "Note saved." : "Note cleared.");
    } catch (err) {
      toast.error(err.message || "Could not save your note.");
    } finally {
      setNoteSaving(false);
    }
  };

  const toggleBookmark = async () => {
    if (!isEnrolled || !activeId) return;
    try {
      const data = await api("/notes/bookmarks", {
        method: "POST",
        body: { courseId: course._id, lessonId: activeId },
      });
      setBookmarks((current) =>
        data.bookmarked
          ? [
              ...current.filter((item) => item.lessonId !== activeId),
              { lessonId: activeId },
            ]
          : current.filter((item) => item.lessonId !== activeId),
      );
      toast.success(
        data.bookmarked ? "Lesson bookmarked." : "Bookmark removed.",
      );
    } catch (err) {
      toast.error(err.message || "Could not update the bookmark.");
    }
  };

  const submitQuiz = async () => {
    const quiz = quizData?.quiz;
    if (!quiz || quizSaving) return;
    const answers = quiz.questions.map((_question, index) =>
      Number.isInteger(quizAnswers[index]) ? quizAnswers[index] : -1,
    );
    setQuizSaving(true);
    try {
      const data = await api(`/courses/${course._id}/quiz/attempt`, {
        method: "POST",
        body: { answers },
      });
      setQuizResult({ ...data, answers });
      setQuizData((current) => {
        if (!current) return current;
        const attempts = [data.attempt, ...(current.attempts || [])];
        const best = attempts.reduce(
          (top, attempt) =>
            !top || attempt.percent > top.percent ? attempt : top,
          null,
        );
        return { ...current, attempts, best };
      });
      toast.success(
        data.attempt.passed
          ? `Quiz passed with ${data.attempt.percent}%.`
          : `You scored ${data.attempt.percent}%. Try again to pass.`,
      );
    } catch (err) {
      toast.error(err.message || "Could not submit your quiz.");
    } finally {
      setQuizSaving(false);
    }
  };

  return (
    <div className="learn-page">
      <div className="container learn__layout">
        <div className="learn__main">
          <div className="learn__top" ref={playerTopRef}>
            <Link
              to={
                isOwner && !isEnrolled
                  ? `/educator/courses/${course._id}/edit`
                  : `/courses/${course._id}`
              }
              className="back-link"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {isOwner && !isEnrolled
                ? "Back to course editor"
                : "Course details"}
            </Link>
            <span className="learn__course-name">{course.title}</span>
          </div>

          {isOwner && !isEnrolled && (
            <div className="notice notice--info">
              <Info size={18} aria-hidden="true" />
              <span>
                Preview mode: you are the educator for this course, so progress
                tracking is off.
              </span>
            </div>
          )}

          {activeLesson ? (
            <>
              <div className="learn__player" ref={playerRef}>
                <VideoPlayer
                  videoUrl={activeLesson.videoUrl}
                  title={activeLesson.title || `Lesson ${activeOrder + 1}`}
                  description={activeLesson.description}
                />
              </div>

              <div className="learn__info">
                <div className="learn__info-text">
                  <span className="eyebrow">
                    Lesson {activeOrder + 1} of {totalLessons}
                    <span className="meta-dot" aria-hidden="true" />
                    <Clock3 size={13} aria-hidden="true" />{" "}
                    {formatDuration(activeLesson.duration)}
                  </span>
                  <h1>{activeLesson.title || `Lesson ${activeOrder + 1}`}</h1>
                  {activeLesson.description && (
                    <p>{activeLesson.description}</p>
                  )}
                </div>

                {isEnrolled && (
                  <button
                    type="button"
                    className={`btn ${completedSet.has(activeId) ? "btn--done" : "btn--dark"} btn--complete`}
                    onClick={toggleComplete}
                    disabled={saving}
                    aria-pressed={completedSet.has(activeId)}
                  >
                    {completedSet.has(activeId) ? (
                      <CheckCircle2 size={19} aria-hidden="true" />
                    ) : (
                      <Circle size={19} aria-hidden="true" />
                    )}
                    {saving
                      ? "Saving…"
                      : completedSet.has(activeId)
                        ? "Completed"
                        : "Mark as complete"}
                  </button>
                )}
              </div>

              {isEnrolled && (
                <div className="notes-panel">
                  <div className="notes-panel__head">
                    <h3>Notes for this lesson</h3>
                    <button
                      type="button"
                      className={`btn btn--ghost btn--sm`}
                      onClick={toggleBookmark}
                      aria-pressed={bookmarked}
                    >
                      <Bookmark size={15} aria-hidden="true" fill={bookmarked ? "currentColor" : "none"} />
                      {bookmarked ? "Bookmarked" : "Bookmark"}
                    </button>
                  </div>
                  <textarea
                    className="input"
                    value={noteText}
                    onChange={(event) => setNoteText(event.target.value)}
                    placeholder="Write your notes for this lesson. Only you can see them."
                    maxLength={5000}
                    aria-label="Lesson notes"
                  />
                  <div className="extra-form__row">
                    <button
                      type="button"
                      className="btn btn--dark btn--sm"
                      onClick={saveNote}
                      disabled={noteSaving}
                    >
                      <Save size={15} aria-hidden="true" /> {noteSaving ? "Saving…" : "Save note"}
                    </button>
                    <span className="hint">Notes are private to your account.</span>
                  </div>
                </div>
              )}

              <div className="learn__nav">
                {previousLesson ? (
                  <button
                    type="button"
                    className="learn-nav-btn"
                    onClick={() => selectLesson(previousLesson._id)}
                  >
                    <ArrowLeft size={17} aria-hidden="true" />
                    <span>
                      <small>Previous lesson</small>
                      <strong>{previousLesson.title || "Previous"}</strong>
                    </span>
                  </button>
                ) : (
                  <span />
                )}
                {nextLesson ? (
                  <button
                    type="button"
                    className="learn-nav-btn learn-nav-btn--next"
                    onClick={() => selectLesson(nextLesson._id)}
                  >
                    <span>
                      <small>Next lesson</small>
                      <strong>{nextLesson.title || "Next"}</strong>
                    </span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </button>
                ) : (
                  isEnrolled &&
                  progress === 100 && (
                    <Link to="/dashboard" className="btn btn--dark btn--sm">
                      Back to my learning{" "}
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  )
                )}
              </div>
            </>
          ) : (
            <div className="empty-card">
              <span className="empty-card__icon">
                <PlayCircle size={26} aria-hidden="true" />
              </span>
              <h3>No lessons are ready to play.</h3>
              <p>
                {isOwner
                  ? "Add a lesson with a video in the course editor, then publish."
                  : "The educator has not added a playable lesson yet."}
              </p>
              {isOwner && (
                <Link
                  to={`/educator/courses/${course._id}/edit`}
                  className="btn btn--dark"
                >
                  Open course editor
                </Link>
              )}
            </div>
          )}

          {isEnrolled && quizData?.quiz && (
            <section className="quiz-card">
              <div className="quiz-card__head">
                <div>
                  <span className="eyebrow">Knowledge check</span>
                  <h2>{quizData.quiz.title}</h2>
                  <p>
                    {quizData.quiz.questions.length} questions · pass mark {quizData.quiz.passPercent}%
                  </p>
                </div>
                {quizData.best && (
                  <span className={`status-badge status-badge--${quizData.best.passed ? "published" : "draft"}`}>
                    Best: {quizData.best.percent}% · {quizData.best.passed ? "Passed" : "Not passed"}
                  </span>
                )}
              </div>

              {quizResult ? (
                <>
                  <div className="quiz-result">
                    <strong>
                      {quizResult.attempt.score}/{quizResult.attempt.total} correct ({quizResult.attempt.percent}%)
                    </strong>
                    <span className={`status-badge status-badge--${quizResult.attempt.passed ? "published" : "draft"}`}>
                      {quizResult.attempt.passed ? "Passed" : `Not passed — pass mark ${quizResult.passPercent}%`}
                    </span>
                  </div>
                  {quizData.quiz.questions.map((question, index) => {
                    const result = quizResult.review[index];
                    const selected = quizResult.answers[index];
                    return (
                      <div className="quiz-question" key={question._id}>
                        <p className="quiz-question__title">{index + 1}. {question.question}</p>
                        <div className="quiz-options">
                          {question.options.map((option, optionIndex) => (
                            <div
                              key={optionIndex}
                              className={`quiz-option ${
                                optionIndex === result.correctIndex
                                  ? "is-correct"
                                  : selected === optionIndex
                                    ? "is-wrong"
                                    : ""
                              }`}
                            >
                              <span>{option}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => {
                      setQuizResult(null);
                      setQuizAnswers({});
                    }}
                  >
                    <RotateCcw size={15} aria-hidden="true" /> Try again
                  </button>
                </>
              ) : (
                <>
                  {quizData.quiz.questions.map((question, index) => (
                    <div className="quiz-question" key={question._id}>
                      <p className="quiz-question__title">{index + 1}. {question.question}</p>
                      <div className="quiz-options">
                        {question.options.map((option, optionIndex) => (
                          <label key={optionIndex} className="quiz-option">
                            <input
                              type="radio"
                              name={`quiz-${question._id}`}
                              checked={quizAnswers[index] === optionIndex}
                              onChange={() =>
                                setQuizAnswers((current) => ({ ...current, [index]: optionIndex }))
                              }
                            />
                            <span>{option}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn btn--dark btn--sm"
                    onClick={submitQuiz}
                    disabled={
                      quizSaving ||
                      quizData.quiz.questions.some((_question, index) => !Number.isInteger(quizAnswers[index]))
                    }
                  >
                    <ListChecks size={16} aria-hidden="true" /> {quizSaving ? "Checking…" : "Submit answers"}
                  </button>
                </>
              )}
            </section>
          )}
        </div>

        <aside className="learn__side">
          <div className="learn-side">
            <div className="learn-side__head">
              <div>
                <span className="eyebrow">Course content</span>
                <h2>
                  {totalLessons} {totalLessons === 1 ? "lesson" : "lessons"}
                </h2>
              </div>
              {isEnrolled && (
                <strong className="learn-side__pct">{progress}%</strong>
              )}
            </div>

            {isEnrolled && (
              <div className="learn-side__progress">
                <div className="progress">
                  <span style={{ width: `${progress}%` }} />
                </div>
                <p>
                  {completedCount} of {totalLessons} lessons complete
                </p>
              </div>
            )}

            <ol className="lesson-list">
              {(course.lessons || []).map((lesson, index) => {
                const done = completedSet.has(lesson._id);
                const active = lesson._id === activeId;
                const playable = !lesson.locked && Boolean(lesson.videoUrl);
                return (
                  <li key={lesson._id}>
                    <button
                      type="button"
                      className={`lesson-row ${active ? "is-active" : ""} ${done ? "is-done" : ""} ${!playable ? "is-locked" : ""}`}
                      onClick={() => playable && selectLesson(lesson._id)}
                      disabled={!playable}
                      aria-current={active ? "true" : undefined}
                    >
                      <span className="lesson-row__mark">
                        {done ? (
                          <Check size={15} aria-hidden="true" />
                        ) : lesson.locked ? (
                          <Lock size={14} aria-hidden="true" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span className="lesson-row__text">
                        <strong>{lesson.title || `Lesson ${index + 1}`}</strong>
                        <small>
                          {active ? (
                            <>
                              <PlayCircle size={13} aria-hidden="true" /> Now
                              playing
                            </>
                          ) : (
                            <>
                              {formatDuration(lesson.duration)}
                              {lesson.isPreview ? " · Free preview" : ""}
                            </>
                          )}
                        </small>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            {isEnrolled && progress === 100 && (
              <div className="complete-banner">
                <PartyPopper size={22} aria-hidden="true" />
                <div>
                  <strong>Course complete!</strong>
                  <p>
                    Great work. You can revisit any lesson whenever you like.
                  </p>
                  <Link to={`/certificate/${course._id}`} className="btn btn--dark btn--sm">
                    <Award size={16} aria-hidden="true" /> View certificate
                  </Link>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
