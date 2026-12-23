import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Circle,
  ExternalLink,
  Image as ImageIcon,
  Info,
  ListChecks,
  Plus,
  Ticket,
  Trash2,
} from "lucide-react";
import { api } from "../api/client.js";
import { useConfig } from "../context/ConfigContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import ImageKitUpload from "../components/ImageKitUpload.jsx";
import MediaImage from "../components/MediaImage.jsx";
import { PageLoader } from "../components/Spinner.jsx";
import { formatPrice } from "../utils/format.js";

let tempCounter = 0;
const makeKey = () => `new-${Date.now()}-${tempCounter++}`;

function blankLesson() {
  return {
    key: makeKey(),
    title: "",
    description: "",
    duration: "",
    isPreview: false,
    videoUrl: "",
    videoFileId: "",
    thumbnailUrl: "",
  };
}

function emptyForm(categories) {
  return {
    title: "",
    subtitle: "",
    description: "",
    category: categories[0] || "Development",
    level: "Beginner",
    price: "",
    thumbnailUrl: "",
    thumbnailFileId: "",
    outcomes: ["", "", ""],
    lessons: [blankLesson()],
    status: "draft",
  };
}

function formFromCourse(course) {
  return {
    title: course.title || "",
    subtitle: course.subtitle || "",
    description: course.description || "",
    category: course.category || "Development",
    level: course.level || "Beginner",
    price:
      course.price !== undefined && course.price !== null
        ? String(course.price)
        : "",
    thumbnailUrl: course.thumbnailUrl || "",
    thumbnailFileId: course.thumbnailFileId || "",
    outcomes: course.outcomes?.length ? [...course.outcomes] : ["", "", ""],
    lessons: (course.lessons || []).map((lesson) => ({
      key: lesson._id,
      _id: lesson._id,
      title: lesson.title || "",
      description: lesson.description || "",
      duration: lesson.duration ? String(lesson.duration) : "",
      isPreview: Boolean(lesson.isPreview),
      videoUrl: lesson.videoUrl || "",
      videoFileId: lesson.videoFileId || "",
      thumbnailUrl: lesson.thumbnailUrl || "",
    })),
    status: course.status || "draft",
  };
}

/** A blank lesson row the educator added but never touched is ignored on save. */
function hasLessonContent(lesson) {
  return Boolean(
    lesson.title.trim() ||
    lesson.description.trim() ||
    lesson.videoUrl.trim() ||
    String(lesson.duration ?? "").trim(),
  );
}

function buildPayload(form, status) {
  return {
    title: form.title.trim(),
    subtitle: form.subtitle.trim(),
    description: form.description.trim(),
    category: form.category,
    level: form.level,
    price: Math.max(0, Math.min(9999, Number(form.price) || 0)),
    thumbnailUrl: form.thumbnailUrl.trim(),
    thumbnailFileId: form.thumbnailFileId || "",
    outcomes: form.outcomes.map((item) => item.trim()).filter(Boolean),
    lessons: form.lessons.filter(hasLessonContent).map((lesson) => {
      const payload = {
        title: lesson.title.trim(),
        description: lesson.description.trim(),
        duration: Math.max(0, Number(lesson.duration) || 0),
        isPreview: Boolean(lesson.isPreview),
        videoUrl: lesson.videoUrl.trim(),
        videoFileId: lesson.videoFileId || "",
        thumbnailUrl: lesson.thumbnailUrl || "",
      };
      if (lesson._id) payload._id = lesson._id;
      return payload;
    }),
    status,
  };
}

export default function CourseEditor() {
  const { id } = useParams();
  const isNew = !id;
  const { config } = useConfig();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(() => emptyForm(config.categories || []));
  const [loading, setLoading] = useState(Boolean(id));
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savingMode, setSavingMode] = useState(null);
  const [quiz, setQuiz] = useState({
    title: "Course quiz",
    passPercent: "60",
    questions: [],
  });
  const [quizSaving, setQuizSaving] = useState(false);
  const [quizAttemptCount, setQuizAttemptCount] = useState(0);
  const [coupons, setCoupons] = useState([]);
  const [couponForm, setCouponForm] = useState({
    code: "",
    percentOff: "20",
    maxUses: "0",
    expiresAt: "",
  });
  const [couponSaving, setCouponSaving] = useState(false);

  const categories = config.categories || [];
  const levels = config.levels || [];
  const configured = Boolean(config.imagekit?.configured);
  const mediaFolderBase = `/forma/courses/${id || "drafts"}`;

  useEffect(() => {
    let active = true;

    if (!id) {
      setForm(emptyForm(config.categories || []));
      setLoadError("");
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    setLoadError("");
    api(`/courses/${id}`)
      .then((data) => {
        if (!active) return;
        if (!data.course.access?.isOwner) {
          setLoadError("You can only edit your own courses.");
          return;
        }
        setForm(formFromCourse(data.course));
      })
      .catch((err) => {
        if (active) setLoadError(err.message || "Could not load this course.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, reloadKey]);

  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    api(`/educator/courses/${id}/quiz`)
      .then((data) => {
        if (!active || !data.quiz) return;
        setQuiz({
          title: data.quiz.title || "Course quiz",
          passPercent: String(data.quiz.passPercent ?? 60),
          questions: (data.quiz.questions || []).map((question) => ({
            key: makeKey(),
            question: question.question,
            options: question.options?.length
              ? [...question.options]
              : ["", ""],
            correctIndex: question.correctIndex ?? 0,
          })),
        });
        setQuizAttemptCount(data.attemptCount || 0);
      })
      .catch(() => {});
    api(`/educator/courses/${id}/coupons`)
      .then((data) => {
        if (active) setCoupons(data.coupons || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [id]);

  const addQuestion = () => {
    setQuiz((current) => ({
      ...current,
      questions: [
        ...current.questions,
        { key: makeKey(), question: "", options: ["", ""], correctIndex: 0 },
      ],
    }));
  };

  const updateQuestion = (key, patch) => {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.map((item) =>
        item.key === key
          ? { ...item, ...(typeof patch === "function" ? patch(item) : patch) }
          : item,
      ),
    }));
  };

  const removeQuestion = (key) => {
    setQuiz((current) => ({
      ...current,
      questions: current.questions.filter((item) => item.key !== key),
    }));
  };

  const saveQuiz = async () => {
    if (!id || quizSaving) return;
    setQuizSaving(true);
    try {
      const data = await api(`/educator/courses/${id}/quiz`, {
        method: "PUT",
        body: {
          title: quiz.title.trim() || "Course quiz",
          passPercent: Math.max(
            0,
            Math.min(100, Number(quiz.passPercent) || 0),
          ),
          questions: quiz.questions.map((item) => ({
            question: item.question.trim(),
            options: item.options.map((option) => option.trim()),
            correctIndex: item.correctIndex,
          })),
        },
      });
      setQuiz((current) => ({
        ...current,
        questions: (data.quiz?.questions || []).map((question) => ({
          key: makeKey(),
          question: question.question,
          options: question.options?.length ? [...question.options] : ["", ""],
          correctIndex: question.correctIndex ?? 0,
        })),
      }));
      toast.success("Quiz saved.");
    } catch (error) {
      toast.error(error.message || "Could not save the quiz.");
    } finally {
      setQuizSaving(false);
    }
  };

  const createCoupon = async (event) => {
    event.preventDefault();
    if (!id || couponSaving) return;
    setCouponSaving(true);
    try {
      const data = await api(`/educator/courses/${id}/coupons`, {
        method: "POST",
        body: {
          code: couponForm.code.trim(),
          percentOff: Number(couponForm.percentOff) || 0,
          maxUses: Number(couponForm.maxUses) || 0,
          expiresAt: couponForm.expiresAt || null,
        },
      });
      setCoupons((current) => [data.coupon, ...current]);
      setCouponForm({
        code: "",
        percentOff: "20",
        maxUses: "0",
        expiresAt: "",
      });
      toast.success("Coupon created.");
    } catch (error) {
      toast.error(error.message || "Could not create the coupon.");
    } finally {
      setCouponSaving(false);
    }
  };

  const toggleCoupon = async (couponId) => {
    try {
      const data = await api(`/educator/courses/${id}/coupons/${couponId}`, {
        method: "PATCH",
      });
      setCoupons((current) =>
        current.map((item) => (item._id === couponId ? data.coupon : item)),
      );
    } catch (error) {
      toast.error(error.message || "Could not update the coupon.");
    }
  };

  const deleteCoupon = async (couponId) => {
    try {
      await api(`/educator/courses/${id}/coupons/${couponId}`, {
        method: "DELETE",
      });
      setCoupons((current) => current.filter((item) => item._id !== couponId));
      toast.success("Coupon deleted.");
    } catch (error) {
      toast.error(error.message || "Could not delete the coupon.");
    }
  };

  if (loading) return <PageLoader label="Opening course editor…" />;

  if (loadError) {
    return (
      <div className="container state-box">
        <span className="empty-card__icon">
          <ImageIcon size={26} aria-hidden="true" />
        </span>
        <h1>We could not open the course editor.</h1>
        <p>{loadError}</p>
        <div className="state-box__actions">
          <Link to="/educator" className="btn btn--dark">
            Back to educator studio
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

  const isPublished = form.status === "published";
  const filledLessons = form.lessons.filter(hasLessonContent);

  const checks = [
    {
      key: "title",
      label: "Course title (3+ characters)",
      ok: form.title.trim().length >= 3,
    },
    {
      key: "description",
      label: "Description (20+ characters)",
      ok: form.description.trim().length >= 20,
    },
    {
      key: "thumbnail",
      label: "Course thumbnail added",
      ok: Boolean(form.thumbnailUrl.trim()),
    },
    {
      key: "lesson",
      label: "At least one lesson started",
      ok: filledLessons.length > 0,
    },
    {
      key: "lessonReady",
      label: "Every started lesson has a title, video and duration",
      ok:
        filledLessons.length > 0 &&
        filledLessons.every(
          (lesson) =>
            lesson.title.trim() &&
            lesson.videoUrl.trim() &&
            Number(lesson.duration) > 0,
        ),
    },
  ];
  const isReady = checks.every((item) => item.ok);

  const setField = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }));

  const updateLesson = (key, patch) => {
    setForm((current) => ({
      ...current,
      lessons: current.lessons.map((lesson) => {
        if (lesson.key !== key) return lesson;
        const changes = typeof patch === "function" ? patch(lesson) : patch;
        return { ...lesson, ...changes };
      }),
    }));
  };

  const addLesson = () => {
    if (form.lessons.length >= 60) {
      toast.info("A course can have up to 60 lessons.");
      return;
    }
    setForm((current) => ({
      ...current,
      lessons: [...current.lessons, blankLesson()],
    }));
  };

  const removeLesson = (key) => {
    setForm((current) => ({
      ...current,
      lessons: current.lessons.filter((lesson) => lesson.key !== key),
    }));
  };

  const moveLesson = (index, direction) => {
    setForm((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.lessons.length) return current;
      const lessons = [...current.lessons];
      const [item] = lessons.splice(index, 1);
      lessons.splice(target, 0, item);
      return { ...current, lessons };
    });
  };

  const updateOutcome = (index, value) => {
    setForm((current) => {
      const outcomes = [...current.outcomes];
      outcomes[index] = value;
      return { ...current, outcomes };
    });
  };

  const addOutcome = () => {
    setForm((current) =>
      current.outcomes.length >= 8
        ? current
        : { ...current, outcomes: [...current.outcomes, ""] },
    );
  };

  const removeOutcome = (index) => {
    setForm((current) => {
      const outcomes = current.outcomes.filter(
        (_, itemIndex) => itemIndex !== index,
      );
      return { ...current, outcomes: outcomes.length ? outcomes : [""] };
    });
  };

  const handleThumbnailUploaded = (result) => {
    if (!result?.url) {
      toast.error("ImageKit did not return an image URL. Please try again.");
      return;
    }
    setForm((current) => ({
      ...current,
      thumbnailUrl: result.url,
      thumbnailFileId: result.fileId || "",
    }));
    toast.success("Thumbnail uploaded to ImageKit.");
  };

  const handleVideoUploaded = (lessonKey, result) => {
    if (!result?.url) {
      toast.error("ImageKit did not return a video URL. Please try again.");
      return;
    }
    updateLesson(lessonKey, (lesson) => {
      const minutes = result.duration
        ? Math.max(1, Math.round(result.duration / 60))
        : null;
      return {
        videoUrl: result.url,
        videoFileId: result.fileId || "",
        thumbnailUrl: result.thumbnailUrl || "",
        ...(lesson.duration || !minutes ? {} : { duration: String(minutes) }),
      };
    });
    toast.success("Video uploaded to ImageKit.");
  };

  const saveCourse = async (status) => {
    if (saving) return;

    if (form.title.trim().length < 3) {
      toast.error("Add a course title of at least 3 characters before saving.");
      return;
    }
    if (status === "published" && !isReady) {
      const firstIssue = checks.find((item) => !item.ok);
      toast.error(`Before publishing: ${firstIssue.label.toLowerCase()}.`);
      return;
    }

    setSaving(true);
    setSavingMode(status);
    const payload = buildPayload(form, status);
    const wasPublished = isPublished;

    try {
      if (id) {
        const data = await api(`/courses/${id}`, {
          method: "PUT",
          body: payload,
        });
        setForm(formFromCourse(data.course));
        if (status === "published") {
          toast.success(
            wasPublished
              ? "Changes saved. Your public page is up to date."
              : "Course published! Students can now find it.",
          );
        } else {
          toast.success(
            wasPublished
              ? "Course unpublished and moved to drafts."
              : "Draft saved.",
          );
        }
      } else {
        const data = await api("/courses", { method: "POST", body: payload });
        toast.success(
          status === "published"
            ? "Course published! Students can now find it."
            : "Draft created. Add your lessons whenever you are ready.",
        );
        navigate(`/educator/courses/${data.course._id}/edit`, {
          replace: true,
        });
      }
    } catch (error) {
      toast.error(error.message || "Could not save the course.");
    } finally {
      setSaving(false);
      setSavingMode(null);
    }
  };

  return (
    <div className="editor-page">
      <div className="container">
        <Link to="/educator" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" /> Back to educator studio
        </Link>

        <header className="editor-head">
          <div>
            <span className="eyebrow">
              {isNew ? "New course" : "Course editor"}
            </span>
            <h1>
              {isNew ? "Create a new course" : form.title || "Untitled course"}
            </h1>
            <div className="editor-head__meta">
              <span className={`status-badge status-badge--${form.status}`}>
                {isPublished ? "Published" : "Draft"}
              </span>
              <span>
                {id
                  ? "Changes are saved when you press a save button."
                  : "Start with the basics. You can save a draft at any time."}
              </span>
            </div>
          </div>
        </header>

        <div className="editor-grid">
          <div className="editor-main">
            <section className="panel editor-section">
              <div className="editor-section__head">
                <span className="editor-section__num">01</span>
                <div>
                  <h2>Course basics</h2>
                  <p>
                    Give learners a clear reason to click and a clear picture of
                    what they will learn.
                  </p>
                </div>
              </div>

              <div className="field">
                <label htmlFor="course-title">
                  Course title <span className="label-hint">Required</span>
                </label>
                <input
                  id="course-title"
                  type="text"
                  value={form.title}
                  onChange={(event) => setField("title", event.target.value)}
                  placeholder="e.g. Modern React: Build Real Interfaces"
                  maxLength={100}
                />
                <div className="field-foot">
                  <span>Short and specific works best.</span>
                  <span>{form.title.length}/100</span>
                </div>
              </div>

              <div className="field">
                <label htmlFor="course-subtitle">Short subtitle</label>
                <input
                  id="course-subtitle"
                  type="text"
                  value={form.subtitle}
                  onChange={(event) => setField("subtitle", event.target.value)}
                  placeholder="One line that sums up the outcome"
                  maxLength={160}
                />
              </div>

              <div className="form-row">
                <div className="field">
                  <label htmlFor="course-category">Category</label>
                  <select
                    id="course-category"
                    value={form.category}
                    onChange={(event) =>
                      setField("category", event.target.value)
                    }
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="course-level">Level</label>
                  <select
                    id="course-level"
                    value={form.level}
                    onChange={(event) => setField("level", event.target.value)}
                  >
                    {levels.map((level) => (
                      <option key={level} value={level}>
                        {level}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="course-description">Description</label>
                <textarea
                  id="course-description"
                  rows={7}
                  value={form.description}
                  onChange={(event) =>
                    setField("description", event.target.value)
                  }
                  placeholder="What is this course about? Who is it for? What will students build or understand by the end?"
                  maxLength={8000}
                />
                <div className="field-foot">
                  <span>At least 20 characters to publish.</span>
                  <span>{form.description.length}/8000</span>
                </div>
              </div>
            </section>

            <section className="panel editor-section">
              <div className="editor-section__head">
                <span className="editor-section__num">02</span>
                <div>
                  <h2>What students will learn</h2>
                  <p>
                    List a few specific outcomes. These appear in the “What
                    you’ll learn” box on your course page.
                  </p>
                </div>
              </div>

              <div className="outcome-list">
                {form.outcomes.map((outcome, index) => (
                  <div className="outcome-row" key={index}>
                    <span className="outcome-row__num">{index + 1}</span>
                    <input
                      type="text"
                      value={outcome}
                      onChange={(event) =>
                        updateOutcome(index, event.target.value)
                      }
                      placeholder="e.g. Build reusable React components with confidence"
                      aria-label={`Learning outcome ${index + 1}`}
                      maxLength={240}
                    />
                    <button
                      type="button"
                      className="icon-btn icon-btn--danger"
                      onClick={() => removeOutcome(index)}
                      aria-label={`Remove learning outcome ${index + 1}`}
                      disabled={form.outcomes.length === 1 && !outcome}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
              {form.outcomes.length < 8 && (
                <button
                  type="button"
                  className="btn btn--soft btn--sm"
                  onClick={addOutcome}
                >
                  <Plus size={15} aria-hidden="true" /> Add outcome
                </button>
              )}
            </section>

            <section className="panel editor-section">
              <div className="editor-section__head">
                <span className="editor-section__num">03</span>
                <div>
                  <h2>Course thumbnail</h2>
                  <p>
                    The first thing students see in the catalog. ImageKit
                    resizes and optimizes it for every screen.
                  </p>
                </div>
              </div>

              <div className="thumb-editor">
                <div className="thumb-editor__preview">
                  <MediaImage
                    src={form.thumbnailUrl}
                    alt="Course thumbnail preview"
                    className="thumb-editor__img"
                    width={720}
                    height={405}
                  />
                </div>
                <div className="thumb-editor__controls">
                  {configured ? (
                    <ImageKitUpload
                      kind="image"
                      folder={`${mediaFolderBase}/thumbnail`}
                      label={
                        form.thumbnailUrl
                          ? "Replace thumbnail"
                          : "Upload thumbnail"
                      }
                      onUploaded={handleThumbnailUploaded}
                    />
                  ) : (
                    <div className="notice notice--info">
                      <Info size={17} aria-hidden="true" />
                      <span>
                        ImageKit uploads are off until you add your keys to{" "}
                        <code>.env</code>. Paste an image link below to keep
                        building.
                      </span>
                    </div>
                  )}

                  <div className="field field--tight">
                    <label htmlFor="thumb-url">
                      {configured ? "Or paste an image URL" : "Image URL"}
                    </label>
                    <input
                      id="thumb-url"
                      type="url"
                      value={form.thumbnailUrl}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          thumbnailUrl: event.target.value,
                          thumbnailFileId: "",
                        }))
                      }
                      placeholder="https://..."
                    />
                  </div>
                  <p className="hint">
                    Landscape 16:9 works best. JPG, PNG or WebP up to 5 MB.
                  </p>
                </div>
              </div>
            </section>

            <section className="panel editor-section">
              <div className="editor-section__head editor-section__head--split">
                <div className="editor-section__head-left">
                  <span className="editor-section__num">04</span>
                  <div>
                    <h2>Curriculum</h2>
                    <p>
                      Add lessons in the order you want students to take them.
                      Videos upload directly to ImageKit.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn--soft btn--sm"
                  onClick={addLesson}
                >
                  <Plus size={15} aria-hidden="true" /> Add lesson
                </button>
              </div>

              {form.lessons.length === 0 && (
                <div className="curriculum-empty">
                  <p>No lessons yet. Add your first lesson to get started.</p>
                  <button
                    type="button"
                    className="btn btn--dark btn--sm"
                    onClick={addLesson}
                  >
                    <Plus size={15} aria-hidden="true" /> Add lesson
                  </button>
                </div>
              )}

              <div className="lesson-editor-list">
                {form.lessons.map((lesson, index) => (
                  <article className="lesson-editor" key={lesson.key}>
                    <div className="lesson-editor__head">
                      <div className="lesson-editor__title">
                        <span className="lesson-editor__num">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <strong>Lesson {index + 1}</strong>
                        {lesson.isPreview && (
                          <span className="pill pill--lime pill--tiny">
                            Free preview
                          </span>
                        )}
                      </div>
                      <div className="lesson-editor__tools">
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => moveLesson(index, -1)}
                          disabled={index === 0}
                          aria-label={`Move lesson ${index + 1} up`}
                          title="Move up"
                        >
                          <ArrowUp size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => moveLesson(index, 1)}
                          disabled={index === form.lessons.length - 1}
                          aria-label={`Move lesson ${index + 1} down`}
                          title="Move down"
                        >
                          <ArrowDown size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          onClick={() => removeLesson(lesson.key)}
                          aria-label={`Remove lesson ${index + 1}`}
                          title="Remove lesson"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="lesson-editor__grid">
                      <div className="field">
                        <label htmlFor={`lesson-title-${lesson.key}`}>
                          Lesson title
                        </label>
                        <input
                          id={`lesson-title-${lesson.key}`}
                          type="text"
                          value={lesson.title}
                          onChange={(event) =>
                            updateLesson(lesson.key, {
                              title: event.target.value,
                            })
                          }
                          placeholder="e.g. Thinking in components"
                          maxLength={140}
                        />
                      </div>
                      <div className="field field--duration">
                        <label htmlFor={`lesson-duration-${lesson.key}`}>
                          Duration (minutes)
                        </label>
                        <input
                          id={`lesson-duration-${lesson.key}`}
                          type="number"
                          min="0"
                          max="10000"
                          step="1"
                          value={lesson.duration}
                          onChange={(event) =>
                            updateLesson(lesson.key, {
                              duration: event.target.value,
                            })
                          }
                          placeholder="e.g. 12"
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor={`lesson-desc-${lesson.key}`}>
                        Lesson description{" "}
                        <span className="label-hint">Optional</span>
                      </label>
                      <textarea
                        id={`lesson-desc-${lesson.key}`}
                        rows={2}
                        value={lesson.description}
                        onChange={(event) =>
                          updateLesson(lesson.key, {
                            description: event.target.value,
                          })
                        }
                        placeholder="One or two sentences about what this lesson covers."
                        maxLength={2000}
                      />
                    </div>

                    <div className="lesson-editor__media">
                      <div className="lesson-editor__video">
                        <span className="field-label">Lesson video</span>
                        <div className="lesson-video-row">
                          {configured && (
                            <ImageKitUpload
                              kind="video"
                              folder={`${mediaFolderBase}/lessons`}
                              label={
                                lesson.videoUrl
                                  ? "Replace video"
                                  : "Upload video"
                              }
                              compact
                              onUploaded={(result) =>
                                handleVideoUploaded(lesson.key, result)
                              }
                            />
                          )}
                          <input
                            className="input input--sm"
                            type="url"
                            value={lesson.videoUrl}
                            onChange={(event) =>
                              updateLesson(lesson.key, {
                                videoUrl: event.target.value,
                                videoFileId: "",
                              })
                            }
                            placeholder={
                              configured
                                ? "Or paste a video link"
                                : "Paste a video link (MP4, WebM or MOV)"
                            }
                            aria-label={`Lesson ${index + 1} video link`}
                          />
                        </div>
                        {lesson.videoUrl.trim() ? (
                          <span className="video-ready">
                            <CheckCircle2 size={15} aria-hidden="true" />
                            Video ready
                            {lesson.videoFileId ? " · stored on ImageKit" : ""}
                          </span>
                        ) : (
                          <p className="hint">
                            {configured
                              ? "Upload an MP4, MOV or WebM (up to 500 MB) or paste a direct video link."
                              : "Add your ImageKit keys to enable uploads, or paste a direct video link."}
                          </p>
                        )}
                      </div>

                      <label className="switch-row">
                        <input
                          type="checkbox"
                          checked={lesson.isPreview}
                          onChange={(event) =>
                            updateLesson(lesson.key, {
                              isPreview: event.target.checked,
                            })
                          }
                        />
                        <span className="switch" aria-hidden="true" />
                        <span className="switch-row__text">
                          <strong>Free preview</strong>
                          <small>
                            Anyone can watch this lesson before enrolling.
                          </small>
                        </span>
                      </label>
                    </div>
                  </article>
                ))}
              </div>

              {form.lessons.length > 0 && (
                <button
                  type="button"
                  className="btn btn--soft btn--sm lesson-add-bottom"
                  onClick={addLesson}
                >
                  <Plus size={15} aria-hidden="true" /> Add another lesson
                </button>
              )}
            </section>

            <section className="panel editor-section">
              <div className="editor-section__head">
                <span className="editor-section__num">05</span>
                <div>
                  <h2>Pricing</h2>
                  <p>
                    Free courses enroll instantly. Paid courses use a demo
                    checkout in this version.
                  </p>
                </div>
              </div>

              <div className="price-editor">
                <div className="field field--price">
                  <label htmlFor="course-price">Price (USD)</label>
                  <div className="price-input">
                    <span>$</span>
                    <input
                      id="course-price"
                      type="number"
                      min="0"
                      max="9999"
                      step="0.01"
                      value={form.price}
                      onChange={(event) =>
                        setField("price", event.target.value)
                      }
                      onBlur={() =>
                        setField(
                          "price",
                          String(
                            Math.max(
                              0,
                              Math.min(9999, Number(form.price) || 0),
                            ),
                          ),
                        )
                      }
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="price-editor__note">
                  <strong>
                    {Number(form.price) === 0
                      ? "Free course"
                      : `${formatPrice(Number(form.price) || 0)} one-time`}
                  </strong>
                  <p>
                    Set the price to 0 to make the course free. Paid enrollments
                    record the sale for your earnings analytics, but no real
                    payment is processed.
                  </p>
                </div>
              </div>
            </section>

            <section className="panel editor-section">
              <div className="editor-section__head">
                <span className="editor-section__num">06</span>
                <div>
                  <h2>Course quiz</h2>
                  <p>
                    Add multiple-choice questions. Enrolled students take the
                    quiz on the learning page.
                  </p>
                </div>
              </div>

              {!id ? (
                <div className="notice notice--info">
                  <Info size={17} aria-hidden="true" />
                  <span>
                    Save the course first. The quiz editor opens after the first
                    save.
                  </span>
                </div>
              ) : (
                <div className="extra-section">
                  <div className="form-row">
                    <div className="field">
                      <label htmlFor="quiz-title">Quiz title</label>
                      <input
                        id="quiz-title"
                        type="text"
                        value={quiz.title}
                        onChange={(event) =>
                          setQuiz((current) => ({
                            ...current,
                            title: event.target.value,
                          }))
                        }
                        maxLength={140}
                        placeholder="e.g. React basics check"
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="quiz-pass">Pass mark (%)</label>
                      <input
                        id="quiz-pass"
                        type="number"
                        min="0"
                        max="100"
                        value={quiz.passPercent}
                        onChange={(event) =>
                          setQuiz((current) => ({
                            ...current,
                            passPercent: event.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  {quizAttemptCount > 0 && (
                    <p className="hint">
                      Students have made {quizAttemptCount} attempts so far.
                    </p>
                  )}

                  {quiz.questions.map((item, index) => (
                    <article className="editor-question" key={item.key}>
                      <div className="editor-question__head">
                        <strong>Question {index + 1}</strong>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          onClick={() => removeQuestion(item.key)}
                          aria-label={`Remove question ${index + 1}`}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                      <input
                        className="input input--sm"
                        type="text"
                        value={item.question}
                        onChange={(event) =>
                          updateQuestion(item.key, {
                            question: event.target.value,
                          })
                        }
                        placeholder="Question text"
                        aria-label={`Question ${index + 1}`}
                      />
                      <p className="hint">
                        Pick the radio button next to the correct answer.
                      </p>
                      {item.options.map((option, optionIndex) => (
                        <div className="editor-option-row" key={optionIndex}>
                          <input
                            type="radio"
                            name={`correct-${item.key}`}
                            checked={item.correctIndex === optionIndex}
                            onChange={() =>
                              updateQuestion(item.key, {
                                correctIndex: optionIndex,
                              })
                            }
                            aria-label={`Mark option ${optionIndex + 1} correct`}
                          />
                          <input
                            className="input input--sm"
                            type="text"
                            value={option}
                            onChange={(event) =>
                              updateQuestion(item.key, (current) => ({
                                options: current.options.map((value, i) =>
                                  i === optionIndex
                                    ? event.target.value
                                    : value,
                                ),
                              }))
                            }
                            placeholder={`Option ${optionIndex + 1}`}
                            aria-label={`Question ${index + 1} option ${optionIndex + 1}`}
                          />
                          {item.options.length > 2 && (
                            <button
                              type="button"
                              className="icon-btn icon-btn--danger"
                              onClick={() =>
                                updateQuestion(item.key, (current) => ({
                                  options: current.options.filter(
                                    (_value, i) => i !== optionIndex,
                                  ),
                                  correctIndex:
                                    current.correctIndex === optionIndex
                                      ? 0
                                      : current.correctIndex > optionIndex
                                        ? current.correctIndex - 1
                                        : current.correctIndex,
                                }))
                              }
                              aria-label={`Remove option ${optionIndex + 1}`}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      ))}
                      {item.options.length < 6 && (
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() =>
                            updateQuestion(item.key, (current) => ({
                              options: [...current.options, ""],
                            }))
                          }
                        >
                          <Plus size={14} aria-hidden="true" /> Add option
                        </button>
                      )}
                    </article>
                  ))}

                  <div className="extra-form__row">
                    <button
                      type="button"
                      className="btn btn--soft btn--sm"
                      onClick={addQuestion}
                      disabled={quiz.questions.length >= 50}
                    >
                      <Plus size={15} aria-hidden="true" /> Add question
                    </button>
                    <button
                      type="button"
                      className="btn btn--dark btn--sm"
                      onClick={saveQuiz}
                      disabled={quizSaving}
                    >
                      <ListChecks size={15} aria-hidden="true" />{" "}
                      {quizSaving ? "Saving…" : "Save quiz"}
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section className="panel editor-section">
              <div className="editor-section__head">
                <span className="editor-section__num">07</span>
                <div>
                  <h2>Coupons</h2>
                  <p>
                    Give students a discount code for this course. Codes apply
                    on the demo checkout.
                  </p>
                </div>
              </div>

              {!id ? (
                <div className="notice notice--info">
                  <Info size={17} aria-hidden="true" />
                  <span>
                    Save the course first. Coupon tools open after the first
                    save.
                  </span>
                </div>
              ) : (
                <div className="extra-section">
                  <form className="extra-form" onSubmit={createCoupon}>
                    <div className="form-row">
                      <div className="field">
                        <label htmlFor="coupon-code">Code</label>
                        <input
                          id="coupon-code"
                          type="text"
                          value={couponForm.code}
                          onChange={(event) =>
                            setCouponForm((current) => ({
                              ...current,
                              code: event.target.value.toUpperCase(),
                            }))
                          }
                          placeholder="e.g. LEARN20"
                          maxLength={30}
                          required
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="coupon-percent">Discount (%)</label>
                        <input
                          id="coupon-percent"
                          type="number"
                          min="1"
                          max="100"
                          value={couponForm.percentOff}
                          onChange={(event) =>
                            setCouponForm((current) => ({
                              ...current,
                              percentOff: event.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="field">
                        <label htmlFor="coupon-uses">
                          Usage limit{" "}
                          <span className="label-hint">0 = no limit</span>
                        </label>
                        <input
                          id="coupon-uses"
                          type="number"
                          min="0"
                          value={couponForm.maxUses}
                          onChange={(event) =>
                            setCouponForm((current) => ({
                              ...current,
                              maxUses: event.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="coupon-expiry">
                          Expiry date{" "}
                          <span className="label-hint">Optional</span>
                        </label>
                        <input
                          id="coupon-expiry"
                          type="date"
                          value={couponForm.expiresAt}
                          onChange={(event) =>
                            setCouponForm((current) => ({
                              ...current,
                              expiresAt: event.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                    <div className="extra-form__row">
                      <button
                        type="submit"
                        className="btn btn--dark btn--sm"
                        disabled={couponSaving || !couponForm.code.trim()}
                      >
                        <Ticket size={15} aria-hidden="true" />{" "}
                        {couponSaving ? "Creating…" : "Create coupon"}
                      </button>
                    </div>
                  </form>

                  {coupons.length === 0 ? (
                    <p className="hint">No coupons yet.</p>
                  ) : (
                    <div className="extra-list">
                      {coupons.map((coupon) => (
                        <div className="coupon-row" key={coupon._id}>
                          <div>
                            <span className="coupon-row__code">
                              <Ticket size={15} aria-hidden="true" />{" "}
                              {coupon.code}
                            </span>
                            <div className="coupon-row__meta">
                              {coupon.percentOff}% off · used {coupon.usedCount}
                              {coupon.maxUses > 0 ? ` / ${coupon.maxUses}` : ""}
                              {coupon.expiresAt
                                ? ` · expires ${new Date(coupon.expiresAt).toLocaleDateString()}`
                                : ""}{" "}
                              · {coupon.active ? "Active" : "Paused"}
                            </div>
                          </div>
                          <div className="coupon-row__actions">
                            <button
                              type="button"
                              className="btn btn--soft btn--sm"
                              onClick={() => toggleCoupon(coupon._id)}
                            >
                              {coupon.active ? "Pause" : "Resume"}
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn--danger"
                              onClick={() => deleteCoupon(coupon._id)}
                              aria-label={`Delete coupon ${coupon.code}`}
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          <aside className="editor-side">
            <div className="editor-side__card">
              <span className="eyebrow">Ready to publish?</span>
              <h2>Publishing checklist</h2>
              <ul className="checklist">
                {checks.map((item) => (
                  <li key={item.key} className={item.ok ? "is-ok" : ""}>
                    {item.ok ? (
                      <CheckCircle2 size={18} aria-hidden="true" />
                    ) : (
                      <Circle size={18} aria-hidden="true" />
                    )}
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>

              <div className="editor-side__actions">
                {isPublished ? (
                  <>
                    <button
                      type="button"
                      className="btn btn--dark btn--block btn--lg"
                      onClick={() => saveCourse("published")}
                      disabled={saving || !isReady}
                    >
                      {saving && savingMode === "published"
                        ? "Saving…"
                        : "Save changes"}
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--block"
                      onClick={() => saveCourse("draft")}
                      disabled={saving}
                    >
                      {saving && savingMode === "draft"
                        ? "Unpublishing…"
                        : "Unpublish course"}
                    </button>
                    {!isReady && (
                      <p className="editor-side__warn">
                        Complete the checklist to save changes while published,
                        or unpublish to keep working.
                      </p>
                    )}
                    {id && (
                      <Link to={`/courses/${id}`} className="editor-side__link">
                        <ExternalLink size={15} aria-hidden="true" /> View
                        public page
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn--dark btn--block btn--lg"
                      onClick={() => saveCourse("published")}
                      disabled={saving || !isReady}
                    >
                      {saving && savingMode === "published"
                        ? "Publishing…"
                        : "Publish course"}
                    </button>
                    <button
                      type="button"
                      className="btn btn--soft btn--block"
                      onClick={() => saveCourse("draft")}
                      disabled={saving}
                    >
                      {saving && savingMode === "draft"
                        ? "Saving…"
                        : "Save draft"}
                    </button>
                    {!isReady && (
                      <p className="editor-side__note">
                        Complete the checklist to publish. You can save a draft
                        at any time.
                      </p>
                    )}
                  </>
                )}
              </div>

              <p className="editor-side__hint">
                {isPublished
                  ? "Saved changes appear on the public course page right away."
                  : "Published courses appear in the catalog right away."}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
