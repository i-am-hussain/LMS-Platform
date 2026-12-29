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
  Heart,
  Info,
  Layers,
  Lock,
  MessageSquare,
  Pencil,
  PlayCircle,
  Send,
  Star,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Avatar from '../components/Avatar.jsx';
import MediaImage from '../components/MediaImage.jsx';
import Modal from '../components/Modal.jsx';
import VideoPlayer from '../components/VideoPlayer.jsx';
import StarRating from '../components/StarRating.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { formatDate, formatDuration, formatPrice, pluralize } from '../utils/format.js';

const metaItem = 'inline-flex items-center gap-1.5 [&_svg]:text-muted-2';
const section = 'border-b border-line py-6 last:border-b-0 last:pb-0';
const reviewCard = 'rounded-xl border border-line bg-surface p-4';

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
  const [wishlisted, setWishlisted] = useState(false);
  const [wishSaving, setWishSaving] = useState(false);
  const [reviewsInfo, setReviewsInfo] = useState({ average: 0, count: 0, reviews: [] });
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [threads, setThreads] = useState([]);
  const [questionText, setQuestionText] = useState('');
  const [qaSaving, setQaSaving] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [couponChecking, setCouponChecking] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api(`/courses/${id}`)
      .then((data) => {
        if (!active) return;
        setCourse(data.course);
        setWishlisted(Boolean(data.course.inWishlist));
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

  useEffect(() => {
    let active = true;
    Promise.all([
      api(`/courses/${id}/reviews`).catch(() => ({ average: 0, count: 0, reviews: [] })),
      api(`/courses/${id}/discussions`).catch(() => ({ threads: [] })),
    ]).then(([reviewData, discussionData]) => {
      if (!active) return;
      setReviewsInfo({
        average: reviewData.average || 0,
        count: reviewData.count || 0,
        reviews: reviewData.reviews || [],
      });
      setThreads(discussionData.threads || []);
    });
    return () => {
      active = false;
    };
  }, [id, reloadKey, user?._id]);

  useEffect(() => {
    const mine = reviewsInfo.reviews.find((item) => item.student?._id === user?._id);
    if (mine) {
      setReviewRating(mine.rating);
      setReviewComment(mine.comment || '');
    }
  }, [reviewsInfo.reviews, user?._id]);

  if (loading) return <PageLoader label="Opening course…" />;

  if (error || !course) {
    return (
      <div className="wrap flex flex-col items-center gap-2.5 py-16 pb-20 text-center">
        <span className="empty-icon"><Layers size={26} aria-hidden="true" /></span>
        <h1 className="font-heading text-[clamp(1.7rem,4vw,2.3rem)] font-extrabold text-ink">We could not open this course.</h1>
        <p className="max-w-[520px] text-[0.9rem] text-muted">{error || 'The course may have been removed.'}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2.5 max-sm:w-full max-sm:flex-col">
          <Link to="/courses" className="btn btn-primary">Browse courses</Link>
          <button type="button" className="btn btn-ghost" onClick={() => setReloadKey((key) => key + 1)}>Try again</button>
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

  const myReview = reviewsInfo.reviews.find((item) => item.student?._id === user?._id) || null;
  const finalPrice = coupon ? coupon.finalPrice : course.price;

  const enrollInCourse = async () => {
    if (enrolling) return;
    setEnrolling(true);
    try {
      await api('/enrollments', {
        method: 'POST',
        body: { courseId: course._id, ...(coupon ? { couponCode: coupon.code } : {}) },
      });
      setCheckoutOpen(false);
      toast.success('You are enrolled. Let’s start learning!');
      navigate(`/learn/${course._id}`);
    } catch (err) {
      toast.error(err.message || 'Could not enroll in this course.');
      setEnrolling(false);
    }
  };

  const toggleWishlist = async () => {
    if (!user) {
      navigate('/login', { state: { from: `/courses/${course._id}` } });
      return;
    }
    if (wishSaving) return;
    setWishSaving(true);
    try {
      const data = await api(`/wishlist/${course._id}`, { method: 'POST' });
      setWishlisted(Boolean(data.inWishlist));
      toast.success(data.message || (data.inWishlist ? 'Saved to your wishlist.' : 'Removed from your wishlist.'));
    } catch (err) {
      toast.error(err.message || 'Could not update your wishlist.');
    } finally {
      setWishSaving(false);
    }
  };

  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponChecking(true);
    setCouponError('');
    try {
      const data = await api('/enrollments/coupon', {
        method: 'POST',
        body: { courseId: course._id, code },
      });
      setCoupon({ ...data.coupon, finalPrice: data.finalPrice });
      toast.success(`Coupon applied: ${data.coupon.percentOff}% off.`);
    } catch (err) {
      setCoupon(null);
      setCouponError(err.message || 'This coupon code is not valid.');
    } finally {
      setCouponChecking(false);
    }
  };

  const submitReview = async (event) => {
    event.preventDefault();
    if (reviewRating < 1) {
      toast.info('Choose a star rating first.');
      return;
    }
    setReviewSaving(true);
    try {
      const data = await api(`/courses/${course._id}/reviews`, {
        method: 'POST',
        body: { rating: reviewRating, comment: reviewComment },
      });
      setReviewsInfo((current) => ({
        average: data.average,
        count: data.ratingCount,
        reviews: [data.review, ...current.reviews.filter((item) => item._id !== data.review._id)],
      }));
      setReviewRating(0);
      setReviewComment('');
      toast.success('Thanks for your review.');
    } catch (err) {
      toast.error(err.message || 'Could not save your review.');
    } finally {
      setReviewSaving(false);
    }
  };

  const deleteReview = async (reviewId) => {
    try {
      const data = await api(`/courses/${course._id}/reviews/${reviewId}`, { method: 'DELETE' });
      setReviewsInfo((current) => ({
        average: data.average,
        count: data.ratingCount,
        reviews: current.reviews.filter((item) => item._id !== reviewId),
      }));
      toast.success('Review deleted.');
    } catch (err) {
      toast.error(err.message || 'Could not delete the review.');
    }
  };

  const askQuestion = async (event) => {
    event.preventDefault();
    if (!questionText.trim()) return;
    setQaSaving(true);
    try {
      const data = await api(`/courses/${course._id}/discussions`, {
        method: 'POST',
        body: { body: questionText },
      });
      setThreads((current) => [{ ...data.item, replies: [] }, ...current]);
      setQuestionText('');
      toast.success('Your question is posted.');
    } catch (err) {
      toast.error(err.message || 'Could not post your question.');
    } finally {
      setQaSaving(false);
    }
  };

  const submitReply = async (threadId) => {
    if (!replyText.trim()) return;
    setQaSaving(true);
    try {
      const data = await api(`/courses/${course._id}/discussions`, {
        method: 'POST',
        body: { body: replyText, parentId: threadId },
      });
      setThreads((current) =>
        current.map((thread) =>
          thread._id === threadId ? { ...thread, replies: [...(thread.replies || []), data.item] } : thread
        )
      );
      setReplyText('');
      setReplyTo(null);
    } catch (err) {
      toast.error(err.message || 'Could not post your reply.');
    } finally {
      setQaSaving(false);
    }
  };

  const deletePost = async (postId, threadId) => {
    try {
      await api(`/courses/${course._id}/discussions/${postId}`, { method: 'DELETE' });
      if (threadId) {
        setThreads((current) =>
          current.map((thread) =>
            thread._id === threadId
              ? { ...thread, replies: (thread.replies || []).filter((reply) => reply._id !== postId) }
              : thread
          )
        );
      } else {
        setThreads((current) => current.filter((thread) => thread._id !== postId));
      }
    } catch (err) {
      toast.error(err.message || 'Could not delete the message.');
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
      document.querySelector('[data-purchase-card]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (!lesson.videoUrl) {
      toast.info('This lesson does not have a video yet.');
      return;
    }
    setPreviewLesson(lesson);
  };

  return (
    <div className="bg-surface pb-12 pt-1">
      <div className="wrap">
        <nav className="flex flex-wrap items-center gap-[7px] py-5 text-[0.76rem] text-muted" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-primary-dark">Home</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to="/courses" className="hover:text-primary-dark">Courses</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to={`/courses?category=${encodeURIComponent(course.category)}`} className="hover:text-primary-dark">
            {course.category}
          </Link>
        </nav>

        <div className="grid grid-cols-1 items-start gap-6 pb-5 min-[1024px]:grid-cols-[minmax(0,1fr)_360px] min-[1024px]:gap-10">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap gap-[7px]">
              <Link to={`/courses?category=${encodeURIComponent(course.category)}`} className="pill pill-lime">{course.category}</Link>
              <span className="pill pill-outline">{course.level}</span>
              {course.status === 'draft' && <span className="pill pill-draft">Draft — only you can see this</span>}
            </div>

            <h1 className="mb-2.5 break-words font-heading text-[clamp(1.7rem,4.5vw,2.5rem)] font-extrabold leading-[1.1] tracking-[-0.04em] text-ink">
              {course.title}
            </h1>
            {course.subtitle && (
              <p className="mb-4 max-w-[640px] break-words text-[0.98rem] leading-[1.55] text-muted">{course.subtitle}</p>
            )}

            <div className="mb-5 flex flex-wrap items-center gap-x-[18px] gap-y-3.5 border-b border-line pb-5 text-[0.8rem] text-muted">
              {educator && (
                <span className="inline-flex items-center gap-2 text-text">
                  <Avatar name={educator.name} src={educator.avatarUrl} size="sm" />
                  <span>By <strong className="font-bold text-ink">{educator.name}</strong></span>
                </span>
              )}
              <span className={metaItem}><PlayCircle size={15} aria-hidden="true" /> {pluralize(course.lessonCount, 'lesson')}</span>
              <span className={metaItem}><Clock3 size={15} aria-hidden="true" /> {formatDuration(course.totalDuration)}</span>
              <span className={metaItem}><Users size={15} aria-hidden="true" /> {course.enrollmentCount > 0 ? pluralize(course.enrollmentCount, 'student') : 'New course'}</span>
              {reviewsInfo.count > 0 && (
                <span className="inline-flex items-center gap-1.5 text-[0.8rem] text-ink [&_svg]:text-star">
                  <Star size={15} aria-hidden="true" fill="currentColor" />
                  <strong>{reviewsInfo.average.toFixed(1)}</strong> ({pluralize(reviewsInfo.count, 'review')})
                </span>
              )}
            </div>

            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#dbe4f5] shadow-[var(--shadow-md)] sm:aspect-[16/8.4] dark:bg-surface-soft">
              <MediaImage
                src={course.thumbnailUrl}
                alt={`${course.title} course thumbnail`}
                className="size-full object-cover"
                width={1200}
                height={675}
                eager
              />
              {previewCandidate && !isEnrolled && !isOwner && (
                <button
                  type="button"
                  className="absolute left-1/2 top-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 rounded-full bg-white/95 py-2 pl-2 pr-[18px] text-ink shadow-[0_16px_36px_rgba(15,23,42,0.28)] transition hover:scale-[1.03]"
                  onClick={() => setPreviewLesson(previewCandidate)}
                >
                  <PlayCircle size={40} aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-full bg-primary p-2.5 text-white" />
                  <span>
                    <small className="block text-left text-[0.62rem] font-bold uppercase tracking-[0.08em] text-primary-dark">Free preview</small>
                    <strong className="block text-left text-[0.84rem] font-semibold text-ink">Watch the first lesson</strong>
                  </span>
                </button>
              )}
            </div>

            {course.outcomes?.length > 0 && (
              <section className={section}>
                <h2 className="mb-3.5 font-heading text-[1.3rem] font-bold tracking-[-0.025em] text-ink">What you’ll learn</h2>
                <ul className="grid grid-cols-1 gap-x-6 gap-y-2.5 rounded-xl border border-line-2 bg-surface-soft p-4 sm:grid-cols-2 sm:p-5">
                  {course.outcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-2.5 text-[0.84rem] leading-[1.5] text-text">
                      <span className="mt-px grid size-[19px] flex-none place-items-center rounded-full bg-success-soft text-success">
                        <Check size={14} aria-hidden="true" />
                      </span>
                      {outcome}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {course.description && (
              <section className={section}>
                <h2 className="mb-3.5 font-heading text-[1.3rem] font-bold tracking-[-0.025em] text-ink">About this course</h2>
                <p className="whitespace-pre-line text-[0.9rem] leading-[1.75] text-text">{course.description}</p>
              </section>
            )}

            <section className={section}>
              <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-3.5">
                <h2 className="font-heading text-[1.3rem] font-bold tracking-[-0.025em] text-ink">Course content</h2>
                <span className="text-[0.78rem] text-muted">{pluralize(course.lessonCount, 'lesson')} · {formatDuration(course.totalDuration)}</span>
              </div>

              {course.lessons.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line-strong p-5 text-[0.84rem] text-muted">
                  <p>Lessons will appear here as soon as the educator adds them.</p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-line bg-surface">
                  {course.lessons.map((lesson, index) => {
                    const done = completedSet.has(lesson._id);
                    return (
                      <button
                        type="button"
                        key={lesson._id}
                        className="flex w-full items-center gap-3 border-b border-line-2 px-3.5 py-3 text-left text-ink transition-colors last:border-b-0 hover:bg-surface-soft sm:px-4"
                        onClick={() => handleLessonClick(lesson)}
                      >
                        <span
                          className={`grid size-7 flex-none place-items-center rounded-full ${
                            done
                              ? 'bg-success-soft text-success'
                              : lesson.locked
                                ? 'bg-surface-soft text-muted-2'
                                : 'bg-primary-soft text-primary'
                          }`}
                        >
                          {done ? <CheckCircle2 size={18} aria-hidden="true" /> : lesson.locked ? <Lock size={16} aria-hidden="true" /> : <PlayCircle size={18} aria-hidden="true" />}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <strong className={`truncate text-[0.84rem] font-semibold ${lesson.locked ? 'text-muted' : 'text-ink'}`}>
                            {index + 1}. {lesson.title || 'Untitled lesson'}
                          </strong>
                          <small className="text-[0.72rem] text-muted">
                            {lesson.duration > 0 ? `${formatDuration(lesson.duration)}` : 'Duration not set'}{lesson.locked ? ' · Enroll to unlock' : ''}
                          </small>
                        </span>
                        {lesson.isPreview && <span className="pill pill-lime pill-tiny hidden xs:inline-flex">Free preview</span>}
                        {done && (
                          <span className="hidden flex-none items-center gap-1 text-[0.7rem] font-semibold text-success sm:inline-flex">
                            <Check size={13} aria-hidden="true" /> Completed
                          </span>
                        )}
                        <span className="grid flex-none place-items-center text-muted-2">
                          {lesson.locked ? <Lock size={15} aria-hidden="true" /> : <PlayCircle size={15} aria-hidden="true" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {educator && (
              <section className={section}>
                <h2 className="mb-3.5 font-heading text-[1.3rem] font-bold tracking-[-0.025em] text-ink">Your educator</h2>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-[18px]">
                  <Avatar name={educator.name} src={educator.avatarUrl} size="xl" />
                  <div className="min-w-0">
                    <h3 className="font-heading text-[1.05rem] font-bold text-ink">{educator.name}</h3>
                    <span className="text-[0.78rem] font-semibold text-primary-dark">{educator.headline || 'Educator on Forma'}</span>
                    {educator.bio && <p className="mt-2.5 text-[0.84rem] leading-[1.65] text-text">{educator.bio}</p>}
                  </div>
                </div>
              </section>
            )}

            <section className={section}>
              <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-3.5">
                <h2 className="font-heading text-[1.3rem] font-bold tracking-[-0.025em] text-ink">Student reviews</h2>
                <span className="text-[0.78rem] text-muted">
                  {reviewsInfo.count > 0
                    ? `${reviewsInfo.average.toFixed(1)} out of 5 · ${pluralize(reviewsInfo.count, 'review')}`
                    : 'No reviews yet'}
                </span>
              </div>

              {isEnrolled && (
                <form className="mb-5 flex flex-col gap-3 rounded-xl border border-line-2 bg-surface-soft p-4" onSubmit={submitReview}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <strong className="text-[0.88rem] text-ink">{myReview ? 'Update your review' : 'Rate this course'}</strong>
                    <StarRating value={reviewRating} onChange={setReviewRating} size={22} label="Your rating" />
                  </div>
                  <textarea
                    className="input"
                    rows={3}
                    value={reviewComment}
                    onChange={(event) => setReviewComment(event.target.value)}
                    placeholder="What did you learn? Who would you recommend this course to?"
                    maxLength={2000}
                    aria-label="Your review"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="submit" className="btn btn-primary btn-sm" disabled={reviewSaving || reviewRating < 1}>
                      {reviewSaving ? 'Saving…' : myReview ? 'Update review' : 'Post review'}
                    </button>
                  </div>
                </form>
              )}

              {reviewsInfo.reviews.length === 0 ? (
                <div className="mini-empty">
                  <Star size={18} aria-hidden="true" />
                  <p>No reviews yet. Students who finish lessons can share their experience here.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {reviewsInfo.reviews.map((review) => (
                    <article className={reviewCard} key={review._id}>
                      <div className="mb-2.5 flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar name={review.student?.name || 'Learner'} src={review.student?.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <strong className="block truncate text-[0.84rem] text-ink">{review.student?.name || 'Forma learner'}</strong>
                            <small className="block text-[0.72rem] text-muted">{formatDate(review.createdAt)}</small>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StarRating value={review.rating} size={15} label={`${review.student?.name || 'Student'} rated this course`} />
                          {review.canDelete && (
                            <button
                              type="button"
                              className="icon-btn icon-btn-danger size-8"
                              onClick={() => deleteReview(review._id)}
                              aria-label="Delete review"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                      {review.comment && <p className="text-[0.86rem] leading-[1.6] text-text">{review.comment}</p>}
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className={section}>
              <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-3.5">
                <h2 className="font-heading text-[1.3rem] font-bold tracking-[-0.025em] text-ink">Questions and answers</h2>
                <span className="text-[0.78rem] text-muted">{pluralize(threads.length, 'question')}</span>
              </div>

              {isEnrolled || isOwner ? (
                <form className="mb-5 flex flex-col gap-3 rounded-xl border border-line-2 bg-surface-soft p-4" onSubmit={askQuestion}>
                  <textarea
                    className="input"
                    rows={3}
                    value={questionText}
                    onChange={(event) => setQuestionText(event.target.value)}
                    placeholder="Ask the educator or other students about this course."
                    maxLength={3000}
                    aria-label="Your question"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="submit" className="btn btn-primary btn-sm" disabled={qaSaving || !questionText.trim()}>
                      <Send size={15} aria-hidden="true" /> {qaSaving ? 'Posting…' : 'Post question'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mini-empty mb-4">
                  <MessageSquare size={18} aria-hidden="true" />
                  <p>Enroll in this course to ask a question or reply to other learners.</p>
                </div>
              )}

              {threads.length === 0 ? (
                <div className="mini-empty">
                  <MessageSquare size={18} aria-hidden="true" />
                  <p>No questions yet. Be the first to ask.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {threads.map((thread) => (
                    <article className={reviewCard} key={thread._id}>
                      <div className="mb-2.5 flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Avatar name={thread.author?.name || 'Learner'} src={thread.author?.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <strong className="block truncate text-[0.84rem] text-ink">
                              {thread.author?.name || 'Forma learner'}
                              {thread.author?.role === 'educator' ? ' · Educator' : ''}
                            </strong>
                            <small className="block text-[0.72rem] text-muted">{formatDate(thread.createdAt, { withTime: true })}</small>
                          </div>
                        </div>
                        {thread.canDelete && (
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger size-8"
                            onClick={() => deletePost(thread._id)}
                            aria-label="Delete question"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      <p className="whitespace-pre-line text-[0.86rem] leading-[1.6] text-text">{thread.body}</p>

                      {(thread.replies?.length > 0 || replyTo === thread._id) && (
                        <div className="mt-3 flex flex-col gap-3 border-l-2 border-line pl-3.5 sm:pl-4">
                          {(thread.replies || []).map((reply) => (
                            <div key={reply._id}>
                              <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <Avatar name={reply.author?.name || 'Learner'} src={reply.author?.avatarUrl} size="xs" />
                                  <div className="min-w-0">
                                    <strong className="block truncate text-[0.82rem] text-ink">
                                      {reply.author?.name || 'Forma learner'}
                                      {reply.author?.role === 'educator' ? ' · Educator' : ''}
                                    </strong>
                                    <small className="block text-[0.7rem] text-muted">{formatDate(reply.createdAt, { withTime: true })}</small>
                                  </div>
                                </div>
                                {reply.canDelete && (
                                  <button
                                    type="button"
                                    className="icon-btn icon-btn-danger size-7"
                                    onClick={() => deletePost(reply._id, thread._id)}
                                    aria-label="Delete reply"
                                  >
                                    <Trash2 size={14} aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                              <p className="whitespace-pre-line text-[0.84rem] leading-[1.6] text-text">{reply.body}</p>
                            </div>
                          ))}
                          {replyTo === thread._id && (
                            <div className="flex flex-col gap-2 sm:flex-row">
                              <input
                                className="input input-sm min-w-0 flex-1"
                                value={replyText}
                                onChange={(event) => setReplyText(event.target.value)}
                                placeholder="Write a reply…"
                                maxLength={3000}
                                aria-label="Your reply"
                              />
                              <button
                                type="button"
                                className="btn btn-primary btn-sm max-sm:w-full"
                                disabled={qaSaving || !replyText.trim()}
                                onClick={() => submitReply(thread._id)}
                              >
                                {qaSaving ? 'Posting…' : 'Reply'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {(isEnrolled || isOwner) && replyTo !== thread._id && (
                        <button
                          type="button"
                          className="link-btn mt-2.5"
                          onClick={() => {
                            setReplyTo(thread._id);
                            setReplyText('');
                          }}
                        >
                          Reply
                        </button>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="min-w-0 min-[1024px]:sticky min-[1024px]:top-[92px]">
            <div className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-md)] sm:p-6" data-purchase-card>
              {isOwner ? (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-[0.7rem] font-bold text-primary-dark">
                    You teach this course
                  </span>
                  <div className="mb-1.5 mt-3 flex flex-wrap items-center gap-2">
                    <span className="font-heading text-[2.1rem] font-extrabold leading-[1.1] tracking-[-0.04em] text-ink">
                      {isFree ? 'Free' : formatPrice(course.price)}
                    </span>
                    <span className={`status-badge status-badge-${course.status}`}>{course.status === 'published' ? 'Published' : 'Draft'}</span>
                  </div>
                  <p className="mb-4 text-[0.8rem] leading-[1.55] text-muted">
                    This is the page students see. Manage lessons, pricing and publishing in the course editor.
                  </p>
                  <div className="flex flex-col gap-2.5">
                    <Link to={`/educator/courses/${course._id}/edit`} className="btn btn-primary btn-block btn-lg">
                      <Pencil size={17} aria-hidden="true" /> Edit course
                    </Link>
                    <Link to={`/educator/courses/${course._id}/analytics`} className="btn btn-ghost btn-block">
                      <BarChart3 size={17} aria-hidden="true" /> View analytics
                    </Link>
                  </div>
                </>
              ) : isEnrolled ? (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-[0.7rem] font-bold text-success">
                    <CheckCircle2 size={17} aria-hidden="true" /> You’re enrolled
                  </span>
                  <div className="mb-4 mt-4">
                    <div className="mb-2 flex justify-between gap-2.5 text-[0.8rem] text-muted">
                      <span>Your progress</span>
                      <strong className="text-ink">{enrollment?.progress || 0}%</strong>
                    </div>
                    <div className="progress">
                      <span style={{ width: `${enrollment?.progress || 0}%` }} />
                    </div>
                    <p className="mt-2 text-[0.74rem] text-muted">
                      {(enrollment?.completedLessonIds?.length || 0)} of {course.lessonCount} lessons complete
                    </p>
                  </div>
                  <Link to={continueTo} className="btn btn-primary btn-block btn-lg">
                    <PlayCircle size={18} aria-hidden="true" /> {(enrollment?.progress || 0) > 0 ? 'Continue learning' : 'Start learning'}
                  </Link>
                  <Link to="/dashboard" className="mt-3 inline-flex items-center gap-1.5 text-[0.8rem] font-semibold text-primary-dark hover:text-primary">
                    Go to My learning <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    className={`btn btn-ghost btn-block mt-3 ${wishlisted ? 'border-primary/40 text-primary-dark' : ''}`}
                    onClick={toggleWishlist}
                    disabled={wishSaving}
                    aria-pressed={wishlisted}
                  >
                    <Heart size={17} aria-hidden="true" fill={wishlisted ? 'currentColor' : 'none'} />
                    {wishlisted ? 'Saved to wishlist' : 'Save to wishlist'}
                  </button>
                </>
              ) : (
                <>
                  <div className="mb-1.5 flex flex-wrap items-baseline gap-2">
                    <span className="font-heading text-[2.1rem] font-extrabold leading-[1.1] tracking-[-0.04em] text-ink">
                      {isFree ? 'Free' : formatPrice(course.price)}
                    </span>
                    {!isFree && <span className="text-[0.78rem] text-muted">one-time access</span>}
                  </div>
                  <p className="mb-4 text-[0.8rem] leading-[1.55] text-muted">
                    {isFree
                      ? 'This course is free. Enroll and start learning right away.'
                      : 'Get full access to every lesson. Learn at your own pace.'}
                  </p>

                  <div className="flex flex-col gap-2.5">
                    <button type="button" className="btn btn-primary btn-block btn-lg" onClick={handlePrimaryAction} disabled={enrolling}>
                      {enrolling && isFree ? 'Enrolling…' : !user ? 'Log in to enroll' : isFree ? 'Enroll for free' : 'Enroll now'}
                      {!enrolling && <ArrowRight size={18} aria-hidden="true" />}
                    </button>

                    {previewCandidate && (
                      <button type="button" className="btn btn-ghost btn-block" onClick={() => setPreviewLesson(previewCandidate)}>
                        <PlayCircle size={17} aria-hidden="true" /> Watch free preview
                      </button>
                    )}
                  </div>

                  {!isFree && (
                    <div className="mt-3.5 flex items-start gap-2 rounded-[9px] bg-surface-soft p-3 text-[0.72rem] leading-[1.5] text-muted [&_svg]:mt-0.5 [&_svg]:flex-none [&_svg]:text-muted-2">
                      <Info size={16} aria-hidden="true" />
                      <span>Paid courses use a demo checkout. No real money is charged. Enrolling records the sale for the educator’s earnings.</span>
                    </div>
                  )}

                  <ul className="mt-4 flex flex-col gap-2 text-[0.8rem] text-text [&_li]:flex [&_li]:items-center [&_li]:gap-2 [&_svg]:flex-none [&_svg]:text-muted-2">
                    <li><PlayCircle size={16} aria-hidden="true" /> {pluralize(course.lessonCount, 'lesson')} · {formatDuration(course.totalDuration)}</li>
                    <li><Layers size={16} aria-hidden="true" /> {course.level} level</li>
                    <li><Clock3 size={16} aria-hidden="true" /> Learn at your own pace</li>
                    <li><CheckCircle2 size={16} aria-hidden="true" /> Lesson progress tracking</li>
                    {educator && <li><Users size={16} aria-hidden="true" /> Taught by {educator.name}</li>}
                  </ul>

                  {course.updatedAt && (
                    <p className="mt-3 text-[0.72rem] text-muted">Last updated {formatDate(course.updatedAt)}</p>
                  )}

                  <button
                    type="button"
                    className={`btn btn-ghost btn-block mt-3.5 ${wishlisted ? 'border-primary/40 text-primary-dark' : ''}`}
                    onClick={toggleWishlist}
                    disabled={wishSaving}
                    aria-pressed={wishlisted}
                  >
                    <Heart size={17} aria-hidden="true" fill={wishlisted ? 'currentColor' : 'none'} />
                    {wishlisted ? 'Saved to wishlist' : 'Save to wishlist'}
                  </button>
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
          <div className="flex flex-col gap-3">
            <VideoPlayer
              videoUrl={previewLesson.videoUrl}
              title={previewLesson.title || 'Lesson preview'}
              description={previewLesson.description}
              poster={previewLesson.thumbnailUrl || course.thumbnailUrl}
            />
            <div className="flex flex-wrap items-center gap-2.5 text-[0.78rem] text-muted">
              <span className="pill pill-lime">{previewLesson.isPreview ? 'Free preview' : isEnrolled || isOwner ? 'Lesson' : 'Preview'}</span>
              {previewLesson.duration > 0 && <span>{formatDuration(previewLesson.duration)}</span>}
            </div>
            {previewLesson.description && <p className="text-[0.86rem] leading-[1.6] text-text">{previewLesson.description}</p>}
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
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-soft p-2.5">
            <MediaImage
              src={course.thumbnailUrl}
              alt=""
              className="h-[60px] w-[104px] flex-none overflow-hidden rounded-lg bg-[#dbe4f5] object-cover dark:bg-surface-soft"
              width={240}
              height={135}
            />
            <div className="min-w-0">
              <strong className="block truncate text-[0.86rem] text-ink">{course.title}</strong>
              {educator && <span className="block truncate text-[0.74rem] text-muted">by {educator.name}</span>}
              <small className="block text-[0.72rem] text-muted">{pluralize(course.lessonCount, 'lesson')} · {formatDuration(course.totalDuration)}</small>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="field-label" htmlFor="coupon-code">
              <span className="inline-flex items-center gap-1.5"><Ticket size={15} aria-hidden="true" /> Coupon code</span>
              <span className="label-hint">Optional</span>
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="coupon-code"
                className="input input-sm min-w-0 flex-1"
                value={couponInput}
                onChange={(event) => {
                  setCouponInput(event.target.value);
                  setCouponError('');
                }}
                placeholder="e.g. LEARN20"
                autoComplete="off"
              />
              <button
                type="button"
                className="btn btn-soft btn-sm max-sm:w-full"
                onClick={applyCoupon}
                disabled={couponChecking || !couponInput.trim()}
              >
                {couponChecking ? 'Checking…' : 'Apply'}
              </button>
            </div>
            {couponError && (
              <p className="form-alert mb-0" role="alert">{couponError}</p>
            )}
            {coupon && (
              <p className="hint">
                Coupon <strong className="text-ink">{coupon.code}</strong> applied: {coupon.percentOff}% off.{' '}
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setCoupon(null);
                    setCouponInput('');
                  }}
                >
                  Remove
                </button>
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2.5 rounded-xl border border-line bg-surface-soft p-3.5 text-[0.84rem]">
            <div className="flex justify-between gap-3 text-text"><span>Course price</span><span>{formatPrice(course.price)}</span></div>
            {coupon && (
              <div className="flex justify-between gap-3 text-success">
                <span>Discount ({coupon.percentOff}%)</span>
                <span>−{formatPrice(Math.max(0, course.price - finalPrice))}</span>
              </div>
            )}
            <div className="flex justify-between gap-3 text-text"><span>Taxes</span><span>$0</span></div>
            <div className="flex items-center justify-between gap-3 border-t border-line pt-2.5 text-ink">
              <span>Total due today</span>
              <strong className="text-[1.05rem] font-extrabold">{formatPrice(finalPrice)}</strong>
            </div>
          </div>

          <div className="notice notice-info">
            <Info size={18} aria-hidden="true" />
            <span>
              <strong>Demo checkout.</strong> This enrolls you and records the amount for the educator’s earnings.
              No card is charged and no real money moves.
            </span>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 max-sm:flex-col-reverse">
            <button type="button" className="btn btn-ghost max-sm:w-full" onClick={() => setCheckoutOpen(false)} disabled={enrolling}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary btn-lg max-sm:w-full" onClick={enrollInCourse} disabled={enrolling}>
              {enrolling ? 'Enrolling…' : `Pay ${formatPrice(finalPrice)} (demo)`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
