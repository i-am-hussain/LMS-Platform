import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Info,
  Layers,
  Lock,
  Pencil,
  PlayCircle,
  Users,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Avatar from '../components/Avatar.jsx';
import MediaImage from '../components/MediaImage.jsx';
import Modal from '../components/Modal.jsx';
import VideoPlayer from '../components/VideoPlayer.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { formatDate, formatDuration, formatPrice, pluralize } from '../utils/format.js';

export default function CourseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [previewLesson, setPreviewLesson] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api(`/courses/${id}`)
      .then((data) => {
        if (active) setCourse(data.course);
      })
      .catch((err) => {
        if (active) {
          setCourse(null);
          setError(err.message || 'Could not load this course.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, user?._id, reloadKey]);

  if (loading) return <PageLoader label="Opening course…" />;

  if (error || !course) {
    return (
      <div className="container state-box">
        <span className="empty-card__icon"><Layers size={26} aria-hidden="true" /></span>
        <h1>We could not open this course.</h1>
        <p>{error || 'The course may have been removed.'}</p>
        <div className="state-box__actions">
          <Link to="/courses" className="btn btn--dark">Browse courses</Link>
          <button type="button" className="btn btn--ghost" onClick={() => setReloadKey((key) => key + 1)}>Try again</button>
        </div>
      </div>
    );
  }

  const isOwner = course.access.isOwner;
  const isEnrolled = course.access.isEnrolled;
  const enrollment = course.enrollment;
  const educator = course.educator;
  const isFree = Number(course.price) === 0;
  const completedSet = new Set(enrollment?.completedLessonIds || []);
  const previewCandidate = course.lessons.find((lesson) => lesson.isPreview && lesson.videoUrl);
  const continueLessonId = enrollment?.lastLessonId || course.lessons.find((lesson) => lesson.videoUrl)?._id;
  const continueTo = `/learn/${course._id}${continueLessonId ? `?lesson=${continueLessonId}` : ''}`;

  const enrollInCourse = async () => {
    if (enrolling) return;
    setEnrolling(true);
    try {
      await api('/enrollments', { method: 'POST', body: { courseId: course._id } });
      setCheckoutOpen(false);
      toast.success('You are enrolled. Let’s start learning!');
      navigate(`/learn/${course._id}`);
    } catch (err) {
      toast.error(err.message || 'Could not enroll in this course.');
      setEnrolling(false);
    }
  };

  const handlePrimaryAction = () => {
    if (!user) {
      navigate('/login', { state: { from: `/courses/${course._id}` } });
      return;
    }
    if (isFree) enrollInCourse();
    else setCheckoutOpen(true);
  };

  const handleLessonClick = (lesson) => {
    if (lesson.locked) {
      toast.info('Enroll in this course to unlock the lesson.');
      document.querySelector('.purchase-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!lesson.videoUrl) {
      toast.info('This lesson does not have a video yet.');
      return;
    }
    setPreviewLesson(lesson);
  };

  return (
    <div className="course-detail-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to="/courses">Courses</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to={`/courses?category=${encodeURIComponent(course.category)}`}>{course.category}</Link>
        </nav>

        <div className="course-detail__grid">
          <div className="course-detail__main">
            <div className="course-detail__badges">
              <Link to={`/courses?category=${encodeURIComponent(course.category)}`} className="pill pill--lime">{course.category}</Link>
              <span className="pill pill--outline">{course.level}</span>
              {course.status === 'draft' && <span className="pill pill--draft">Draft — only you can see this</span>}
            </div>

            <h1 className="course-detail__title">{course.title}</h1>
            {course.subtitle && <p className="course-detail__subtitle">{course.subtitle}</p>}

            <div className="course-detail__meta">
              {educator && (
                <span className="course-detail__educator">
                  <Avatar name={educator.name} src={educator.avatarUrl} size="sm" />
                  <span>By <strong>{educator.name}</strong></span>
                </span>
              )}
              <span className="inline-icon"><PlayCircle size={15} aria-hidden="true" /> {pluralize(course.lessonCount, 'lesson')}</span>
              <span className="inline-icon"><Clock3 size={15} aria-hidden="true" /> {formatDuration(course.totalDuration)}</span>
              <span className="inline-icon"><Users size={15} aria-hidden="true" /> {course.enrollmentCount > 0 ? pluralize(course.enrollmentCount, 'student') : 'New course'}</span>
            </div>

            <div className="course-detail__hero">
              <MediaImage
                src={course.thumbnailUrl}
                alt={`${course.title} course thumbnail`}
                className="course-detail__hero-img"
                width={1200}
                height={675}
                eager
              />
              {previewCandidate && !isEnrolled && !isOwner && (
                <button type="button" className="hero-preview-btn" onClick={() => setPreviewLesson(previewCandidate)}>
                  <PlayCircle size={20} aria-hidden="true" />
                  <span>
                    <small>Free preview</small>
                    <strong>Watch the first lesson</strong>
                  </span>
                </button>
              )}
            </div>

            {course.outcomes?.length > 0 && (
              <section className="detail-section">
                <h2>What you’ll learn</h2>
                <ul className="outcomes">
                  {course.outcomes.map((outcome) => (
                    <li key={outcome}>
                      <span className="outcomes__check"><Check size={14} aria-hidden="true" /></span>
                      {outcome}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {course.description && (
              <section className="detail-section">
                <h2>About this course</h2>
                <p className="prose">{course.description}</p>
              </section>
            )}

            <section className="detail-section">
              <div className="detail-section__head">
                <h2>Course content</h2>
                <span>{pluralize(course.lessonCount, 'lesson')} · {formatDuration(course.totalDuration)}</span>
              </div>

              {course.lessons.length === 0 ? (
                <div className="curriculum-empty">
                  <p>Lessons will appear here as soon as the educator adds them.</p>
                </div>
              ) : (
                <div className="curriculum">
                  {course.lessons.map((lesson, index) => {
                    const done = completedSet.has(lesson._id);
                    return (
                      <button
                        type="button"
                        key={lesson._id}
                        className={`curriculum-row ${lesson.locked ? 'is-locked' : ''} ${done ? 'is-done' : ''}`}
                        onClick={() => handleLessonClick(lesson)}
                      >
                        <span className="curriculum-row__mark">
                          {done ? <CheckCircle2 size={18} aria-hidden="true" /> : lesson.locked ? <Lock size={16} aria-hidden="true" /> : <PlayCircle size={18} aria-hidden="true" />}
                        </span>
                        <span className="curriculum-row__text">
                          <strong>{index + 1}. {lesson.title || 'Untitled lesson'}</strong>
                          <small>{lesson.duration > 0 ? `${formatDuration(lesson.duration)}` : 'Duration not set'}{lesson.locked ? ' · Enroll to unlock' : ''}</small>
                        </span>
                        {lesson.isPreview && <span className="curriculum-row__tag">Free preview</span>}
                        {done && <span className="curriculum-row__done"><Check size={13} aria-hidden="true" /> Completed</span>}
                        <span className="curriculum-row__action">
                          {lesson.locked ? <Lock size={15} aria-hidden="true" /> : <PlayCircle size={15} aria-hidden="true" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {educator && (
              <section className="detail-section">
                <h2>Your educator</h2>
                <div className="educator-card">
                  <Avatar name={educator.name} src={educator.avatarUrl} size="xl" />
                  <div>
                    <h3>{educator.name}</h3>
                    <span className="educator-card__role">{educator.headline || 'Educator on Forma'}</span>
                    {educator.bio && <p>{educator.bio}</p>}
                  </div>
                </div>
              </section>
            )}
          </div>

          <aside className="course-detail__aside">
            <div className="purchase-card">
              {isOwner ? (
                <>
                  <span className="purchase-card__flag">You teach this course</span>
                  <div className="purchase-card__price-row">
                    <span className="purchase-card__price">{isFree ? 'Free' : formatPrice(course.price)}</span>
                    <span className={`status-badge status-badge--${course.status}`}>{course.status === 'published' ? 'Published' : 'Draft'}</span>
                  </div>
                  <p className="purchase-card__note">
                    This is the page students see. Manage lessons, pricing and publishing in the course editor.
                  </p>
                  <Link to={`/educator/courses/${course._id}/edit`} className="btn btn--dark btn--block btn--lg">
                    <Pencil size={17} aria-hidden="true" /> Edit course
                  </Link>
                  <Link to={`/educator/courses/${course._id}/analytics`} className="btn btn--ghost btn--block">
                    <BarChart3 size={17} aria-hidden="true" /> View analytics
                  </Link>
                </>
              ) : isEnrolled ? (
                <>
                  <span className="purchase-card__flag purchase-card__flag--success">
                    <CheckCircle2 size={17} aria-hidden="true" /> You’re enrolled
                  </span>
                  <div className="purchase-card__progress">
                    <div>
                      <span>Your progress</span>
                      <strong>{enrollment?.progress || 0}%</strong>
                    </div>
                    <div className="progress">
                      <span style={{ width: `${enrollment?.progress || 0}%` }} />
                    </div>
                    <p>{(enrollment?.completedLessonIds?.length || 0)} of {course.lessonCount} lessons complete</p>
                  </div>
                  <Link to={continueTo} className="btn btn--dark btn--block btn--lg">
                    <PlayCircle size={18} aria-hidden="true" /> {(enrollment?.progress || 0) > 0 ? 'Continue learning' : 'Start learning'}
                  </Link>
                  <Link to="/dashboard" className="purchase-card__text-link">
                    Go to My learning <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </>
              ) : (
                <>
                  <div className="purchase-card__price-row">
                    <span className="purchase-card__price">{isFree ? 'Free' : formatPrice(course.price)}</span>
                    {!isFree && <span className="purchase-card__one-time">one-time access</span>}
                  </div>
                  <p className="purchase-card__note">
                    {isFree
                      ? 'This course is free. Enroll and start learning right away.'
                      : 'Get full access to every lesson. Learn at your own pace.'}
                  </p>

                  <button type="button" className="btn btn--dark btn--block btn--lg" onClick={handlePrimaryAction} disabled={enrolling}>
                    {enrolling && isFree ? 'Enrolling…' : !user ? 'Log in to enroll' : isFree ? 'Enroll for free' : 'Enroll now'}
                    {!enrolling && <ArrowRight size={18} aria-hidden="true" />}
                  </button>

                  {previewCandidate && (
                    <button type="button" className="btn btn--ghost btn--block" onClick={() => setPreviewLesson(previewCandidate)}>
                      <PlayCircle size={17} aria-hidden="true" /> Watch free preview
                    </button>
                  )}

                  {!isFree && (
                    <div className="purchase-card__demo">
                      <Info size={16} aria-hidden="true" />
                      <span>Paid courses use a demo checkout. No real money is charged. Enrolling records the sale for the educator’s earnings.</span>
                    </div>
                  )}

                  <ul className="purchase-card__includes">
                    <li><PlayCircle size={16} aria-hidden="true" /> {pluralize(course.lessonCount, 'lesson')} · {formatDuration(course.totalDuration)}</li>
                    <li><Layers size={16} aria-hidden="true" /> {course.level} level</li>
                    <li><Clock3 size={16} aria-hidden="true" /> Learn at your own pace</li>
                    <li><CheckCircle2 size={16} aria-hidden="true" /> Lesson progress tracking</li>
                    {educator && <li><Users size={16} aria-hidden="true" /> Taught by {educator.name}</li>}
                  </ul>

                  {course.updatedAt && (
                    <p className="purchase-card__updated">Last updated {formatDate(course.updatedAt)}</p>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      </div>

      <Modal
        open={Boolean(previewLesson)}
        onClose={() => setPreviewLesson(null)}
        title={previewLesson ? previewLesson.title || 'Lesson preview' : 'Lesson preview'}
        size="lg"
      >
        {previewLesson && (
          <div className="preview-modal">
            <VideoPlayer
              videoUrl={previewLesson.videoUrl}
              title={previewLesson.title || 'Lesson preview'}
              description={previewLesson.description}
              poster={previewLesson.thumbnailUrl || course.thumbnailUrl}
            />
            <div className="preview-modal__meta">
              <span className="pill pill--lime">{previewLesson.isPreview ? 'Free preview' : isEnrolled || isOwner ? 'Lesson' : 'Preview'}</span>
              {previewLesson.duration > 0 && <span>{formatDuration(previewLesson.duration)}</span>}
            </div>
            {previewLesson.description && <p className="preview-modal__desc">{previewLesson.description}</p>}
          </div>
        )}
      </Modal>

      <Modal
        open={checkoutOpen}
        onClose={() => {
          if (!enrolling) setCheckoutOpen(false);
        }}
        title="Checkout"
      >
        <div className="checkout">
          <div className="checkout__course">
            <MediaImage
              src={course.thumbnailUrl}
              alt=""
              className="checkout__thumb"
              width={240}
              height={135}
            />
            <div>
              <strong>{course.title}</strong>
              {educator && <span>by {educator.name}</span>}
              <small>{pluralize(course.lessonCount, 'lesson')} · {formatDuration(course.totalDuration)}</small>
            </div>
          </div>

          <div className="checkout__rows">
            <div><span>Course price</span><span>{formatPrice(course.price)}</span></div>
            <div><span>Taxes</span><span>$0</span></div>
            <div className="checkout__total"><span>Total due today</span><strong>{formatPrice(course.price)}</strong></div>
          </div>

          <div className="notice notice--info">
            <Info size={18} aria-hidden="true" />
            <span>
              <strong>Demo checkout.</strong> This enrolls you and records the amount for the educator’s earnings.
              No card is charged and no real money moves.
            </span>
          </div>

          <div className="checkout__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setCheckoutOpen(false)} disabled={enrolling}>
              Cancel
            </button>
            <button type="button" className="btn btn--dark btn--lg" onClick={enrollInCourse} disabled={enrolling}>
              {enrolling ? 'Enrolling…' : `Pay ${formatPrice(course.price)} (demo)`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
