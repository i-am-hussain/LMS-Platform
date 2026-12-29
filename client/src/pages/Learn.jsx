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
      <div className="wrap flex flex-col items-center gap-2.5 py-16 pb-20 text-center">
        <span className="empty-icon">
          <Lock size={25} aria-hidden="true" />
        </span>
        <h1 className="font-heading text-[clamp(1.7rem,4vw,2.3rem)] font-extrabold text-ink">This lesson is not available.</h1>
        <p className="max-w-[520px] text-[0.9rem] text-muted">{error}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2.5 max-sm:w-full max-sm:flex-col">
          <Link to={`/courses/${courseId}`} className="btn btn-primary">
            Back to course
          </Link>
          <button
            type="button"
            className="btn btn-ghost"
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

  const isDone = completedSet.has(activeId);
  const navBtn =
    "flex min-w-0 max-w-[48%] items-center gap-2.5 rounded-xl border border-line bg-surface px-2.5 py-2.5 text-left text-ink no-underline transition-colors hover:border-line-strong hover:bg-surface-soft sm:max-w-[300px] sm:px-4";

  return (
    <div className="bg-paper pb-12 pt-4">
      <div className="wrap grid grid-cols-1 items-start gap-6 min-[1024px]:grid-cols-[minmax(0,1fr)_340px] min-[1024px]:gap-7">
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2" ref={playerTopRef}>
            <Link
              to={
                isOwner && !isEnrolled
                  ? `/educator/courses/${course._id}/edit`
                  : `/courses/${course._id}`
              }
              className="back-link mb-0"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {isOwner && !isEnrolled ? "Back to course editor" : "Course details"}
            </Link>
            <span className="max-w-full truncate text-[0.8rem] font-semibold text-muted">{course.title}</span>
          </div>

          {isOwner && !isEnrolled && (
            <div className="notice notice-info mb-4">
              <Info size={18} aria-hidden="true" />
              <span>
                Preview mode: you are the educator for this course, so progress
                tracking is off.
              </span>
            </div>
          )}

          {activeLesson ? (
            <>
              <div className="mb-5" ref={playerRef}>
                <VideoPlayer
                  videoUrl={activeLesson.videoUrl}
                  title={activeLesson.title || `Lesson ${activeOrder + 1}`}
                  description={activeLesson.description}
                />
              </div>

              <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <span className="eyebrow mb-1.5 flex-wrap">
                    Lesson {activeOrder + 1} of {totalLessons}
                    <span className="size-[3px] rounded-full bg-current opacity-55" aria-hidden="true" />
                    <Clock3 size={13} aria-hidden="true" /> {formatDuration(activeLesson.duration)}
                  </span>
                  <h1 className="break-words font-heading text-[clamp(1.4rem,3vw,1.9rem)] font-extrabold leading-tight tracking-[-0.03em] text-ink">
                    {activeLesson.title || `Lesson ${activeOrder + 1}`}
                  </h1>
                  {activeLesson.description && (
                    <p className="mt-2 text-[0.9rem] leading-[1.6] text-muted">{activeLesson.description}</p>
                  )}
                </div>

                {isEnrolled && (
                  <button
                    type="button"
                    className={`btn flex-none max-sm:w-full ${isDone ? "btn-done" : "btn-primary"}`}
                    onClick={toggleComplete}
                    disabled={saving}
                    aria-pressed={isDone}
                  >
                    {isDone ? (
                      <CheckCircle2 size={19} aria-hidden="true" />
                    ) : (
                      <Circle size={19} aria-hidden="true" />
                    )}
                    {saving ? "Saving…" : isDone ? "Completed" : "Mark as complete"}
                  </button>
                )}
              </div>

              {isEnrolled && (
                <div className="mb-5 rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-sm)] sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-heading text-[1rem] font-bold text-ink">Notes for this lesson</h3>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={toggleBookmark}
                      aria-pressed={bookmarked}
                    >
                      <Bookmark size={15} aria-hidden="true" fill={bookmarked ? "currentColor" : "none"} />
                      {bookmarked ? "Bookmarked" : "Bookmark"}
                    </button>
                  </div>
                  <textarea
                    className="input min-h-[110px]"
                    rows={4}
                    value={noteText}
                    onChange={(event) => setNoteText(event.target.value)}
                    placeholder="Write your notes for this lesson. Only you can see them."
                    maxLength={5000}
                    aria-label="Lesson notes"
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={saveNote}
                      disabled={noteSaving}
                    >
                      <Save size={15} aria-hidden="true" /> {noteSaving ? "Saving…" : "Save note"}
                    </button>
                    <span className="hint">Notes are private to your account.</span>
                  </div>
                </div>
              )}

              <div className="mb-5 flex items-center justify-between gap-3">
                {previousLesson ? (
                  <button
                    type="button"
                    className={navBtn}
                    onClick={() => selectLesson(previousLesson._id)}
                  >
                    <ArrowLeft size={17} aria-hidden="true" className="flex-none" />
                    <span className="min-w-0">
                      <small className="block text-[0.64rem] font-semibold uppercase tracking-[0.06em] text-muted">Previous lesson</small>
                      <strong className="block truncate text-[0.8rem] font-semibold text-ink">{previousLesson.title || "Previous"}</strong>
                    </span>
                  </button>
                ) : (
                  <span />
                )}
                {nextLesson ? (
                  <button
                    type="button"
                    className={`${navBtn} ml-auto text-right`}
                    onClick={() => selectLesson(nextLesson._id)}
                  >
                    <span className="min-w-0">
                      <small className="block text-[0.64rem] font-semibold uppercase tracking-[0.06em] text-muted">Next lesson</small>
                      <strong className="block truncate text-[0.8rem] font-semibold text-ink">{nextLesson.title || "Next"}</strong>
                    </span>
                    <ArrowRight size={17} aria-hidden="true" className="flex-none" />
                  </button>
                ) : (
                  isEnrolled &&
                  progress === 100 && (
                    <Link to="/dashboard" className="btn btn-primary btn-sm">
                      Back to my learning <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  )
                )}
              </div>
            </>
          ) : (
            <div className="empty-card">
              <span className="empty-icon">
                <PlayCircle size={26} aria-hidden="true" />
              </span>
              <h3>No lessons are ready to play.</h3>
              <p>
                {isOwner
                  ? "Add a lesson with a video in the course editor, then publish."
                  : "The educator has not added a playable lesson yet."}
              </p>
              {isOwner && (
                <Link to={`/educator/courses/${course._id}/edit`} className="btn btn-primary mt-2">
                  Open course editor
                </Link>
              )}
            </div>
          )}

          {isEnrolled && quizData?.quiz && (
            <section className="mt-6 rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-sm)] sm:p-6">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="eyebrow">Knowledge check</span>
                  <h2 className="font-heading text-[1.2rem] font-bold tracking-[-0.02em] text-ink">{quizData.quiz.title}</h2>
                  <p className="mt-1 text-[0.8rem] text-muted">
                    {quizData.quiz.questions.length} questions · pass mark {quizData.quiz.passPercent}%
                  </p>
                </div>
                {quizData.best && (
                  <span className={`status-badge ${quizData.best.passed ? "status-badge-published" : "status-badge-draft"}`}>
                    Best: {quizData.best.percent}% · {quizData.best.passed ? "Passed" : "Not passed"}
                  </span>
                )}
              </div>

              {quizResult ? (
                <>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-line bg-surface-soft p-3.5">
                    <strong className="text-[0.9rem] text-ink">
                      {quizResult.attempt.score}/{quizResult.attempt.total} correct ({quizResult.attempt.percent}%)
                    </strong>
                    <span className={`status-badge ${quizResult.attempt.passed ? "status-badge-published" : "status-badge-draft"}`}>
                      {quizResult.attempt.passed ? "Passed" : `Not passed — pass mark ${quizResult.passPercent}%`}
                    </span>
                  </div>
                  {quizData.quiz.questions.map((question, index) => {
                    const result = quizResult.review[index];
                    const selected = quizResult.answers[index];
                    return (
                      <div className="mb-4" key={question._id}>
                        <p className="mb-2.5 text-[0.88rem] font-semibold text-ink">{index + 1}. {question.question}</p>
                        <div className="flex flex-col gap-2">
                          {question.options.map((option, optionIndex) => {
                            const tone =
                              optionIndex === result.correctIndex
                                ? "border-success/40 bg-success-soft text-ink"
                                : selected === optionIndex
                                  ? "border-danger/40 bg-danger-soft text-ink"
                                  : "border-line bg-surface text-text";
                            return (
                              <div
                                key={optionIndex}
                                className={`flex items-start gap-2.5 rounded-[10px] border px-3 py-2.5 text-[0.84rem] ${tone}`}
                              >
                                <span>{option}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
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
                    <div className="mb-4" key={question._id}>
                      <p className="mb-2.5 text-[0.88rem] font-semibold text-ink">{index + 1}. {question.question}</p>
                      <div className="flex flex-col gap-2">
                        {question.options.map((option, optionIndex) => (
                          <label
                            key={optionIndex}
                            className="flex cursor-pointer items-start gap-2.5 rounded-[10px] border border-line bg-surface px-3 py-2.5 text-[0.84rem] text-text transition-colors hover:border-line-strong has-[:checked]:border-primary has-[:checked]:bg-primary-soft"
                          >
                            <input
                              type="radio"
                              name={`quiz-${question._id}`}
                              className="mt-0.5 flex-none accent-[var(--primary)]"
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
                    className="btn btn-primary btn-sm"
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

        <aside className="min-w-0 min-[1024px]:sticky min-[1024px]:top-[92px]">
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-sm)] sm:p-5">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <span className="eyebrow">Course content</span>
                <h2 className="font-heading text-[1.1rem] font-bold tracking-[-0.02em] text-ink">
                  {totalLessons} {totalLessons === 1 ? "lesson" : "lessons"}
                </h2>
              </div>
              {isEnrolled && (
                <strong className="font-heading text-[1.2rem] font-extrabold text-primary">{progress}%</strong>
              )}
            </div>

            {isEnrolled && (
              <div className="mb-3">
                <div className="progress">
                  <span style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-2 text-[0.76rem] text-muted">
                  {completedCount} of {totalLessons} lessons complete
                </p>
              </div>
            )}

            <ol className="flex max-h-[320px] flex-col gap-1 overflow-y-auto pr-1 min-[1024px]:max-h-[440px]">
              {(course.lessons || []).map((lesson, index) => {
                const done = completedSet.has(lesson._id);
                const active = lesson._id === activeId;
                const playable = !lesson.locked && Boolean(lesson.videoUrl);
                return (
                  <li key={lesson._id}>
                    <button
                      type="button"
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left text-ink transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                        active
                          ? "border-primary/30 bg-primary-soft"
                          : "border-transparent hover:bg-surface-soft"
                      }`}
                      onClick={() => playable && selectLesson(lesson._id)}
                      disabled={!playable}
                      aria-current={active ? "true" : undefined}
                    >
                      <span
                        className={`grid size-7 flex-none place-items-center rounded-full text-[0.7rem] font-bold ${
                          done
                            ? "bg-success-soft text-success"
                            : lesson.locked
                              ? "bg-surface-soft text-muted-2"
                              : active
                                ? "bg-primary text-white"
                                : "bg-primary-soft text-primary"
                        }`}
                      >
                        {done ? (
                          <Check size={15} aria-hidden="true" />
                        ) : lesson.locked ? (
                          <Lock size={14} aria-hidden="true" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <strong className={`block truncate text-[0.8rem] font-semibold ${active ? "text-primary-dark" : "text-ink"}`}>
                          {lesson.title || `Lesson ${index + 1}`}
                        </strong>
                        <small className="flex items-center gap-1 text-[0.68rem] text-muted">
                          {active ? (
                            <>
                              <PlayCircle size={13} aria-hidden="true" /> Now playing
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
              <div className="mt-4 flex gap-2.5 rounded-xl border border-lime/40 bg-lime-soft p-3.5 text-[#3f6212] dark:text-[#d9f99d]">
                <PartyPopper size={22} aria-hidden="true" className="flex-none" />
                <div className="min-w-0">
                  <strong className="block text-[0.86rem] font-bold text-ink dark:text-[#d9f99d]">Course complete!</strong>
                  <p className="mt-0.5 text-[0.76rem] leading-[1.5]">
                    Great work. You can revisit any lesson whenever you like.
                  </p>
                  <Link to={`/certificate/${course._id}`} className="btn btn-primary btn-sm mt-2.5">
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
