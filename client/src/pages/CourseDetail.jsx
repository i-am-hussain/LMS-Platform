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
              {reviewsInfo.count > 0 && (
                <span className="rating-inline">
                  <Star size={15} aria-hidden="true" fill="currentColor" />
                  <strong>{reviewsInfo.average.toFixed(1)}</strong> ({pluralize(reviewsInfo.count, 'review')})
                </span>
              )}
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

            <section className="detail-section">
              <div className="detail-section__head">
                <h2>Student reviews</h2>
                <span>
                  {reviewsInfo.count > 0
                    ? `${reviewsInfo.average.toFixed(1)} out of 5 · ${pluralize(reviewsInfo.count, 'review')}`
                    : 'No reviews yet'}
                </span>
              </div>

              {isEnrolled && (
                <form className="extra-form extra-section" onSubmit={submitReview}>
                  <div className="extra-form__row">
                    <strong>{myReview ? 'Update your review' : 'Rate this course'}</strong>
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
                  <div className="extra-form__row">
                    <button type="submit" className="btn btn--dark btn--sm" disabled={reviewSaving || reviewRating < 1}>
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
                <div className="extra-list">
                  {reviewsInfo.reviews.map((review) => (
                    <article className="extra-card" key={review._id}>
                      <div className="extra-card__head">
                        <div className="extra-card__who">
                          <Avatar name={review.student?.name || 'Learner'} src={review.student?.avatarUrl} size="sm" />
                          <div>
                            <strong>{review.student?.name || 'Forma learner'}</strong>
                            <small>{formatDate(review.createdAt)}</small>
                          </div>
                        </div>
                        <div className="extra-form__row">
                          <StarRating value={review.rating} size={15} label={`${review.student?.name || 'Student'} rated this course`} />
                          {review.canDelete && (
                            <button
                              type="button"
                              className="icon-btn icon-btn--danger"
                              onClick={() => deleteReview(review._id)}
                              aria-label="Delete review"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                      {review.comment && <p className="extra-card__body">{review.comment}</p>}
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="detail-section">
              <div className="detail-section__head">
                <h2>Questions and answers</h2>
                <span>{pluralize(threads.length, 'question')}</span>
              </div>

              {isEnrolled || isOwner ? (
                <form className="extra-form extra-section" onSubmit={askQuestion}>
                  <textarea
                    className="input"
                    rows={3}
                    value={questionText}
                    onChange={(event) => setQuestionText(event.target.value)}
                    placeholder="Ask the educator or other students about this course."
                    maxLength={3000}
                    aria-label="Your question"
                  />
                  <div className="extra-form__row">
                    <button type="submit" className="btn btn--dark btn--sm" disabled={qaSaving || !questionText.trim()}>
                      <Send size={15} aria-hidden="true" /> {qaSaving ? 'Posting…' : 'Post question'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mini-empty">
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
                <div className="extra-list">
                  {threads.map((thread) => (
                    <article className="extra-card" key={thread._id}>
                      <div className="extra-card__head">
                        <div className="extra-card__who">
                          <Avatar name={thread.author?.name || 'Learner'} src={thread.author?.avatarUrl} size="sm" />
                          <div>
                            <strong>
                              {thread.author?.name || 'Forma learner'}
                              {thread.author?.role === 'educator' ? ' · Educator' : ''}
                            </strong>
                            <small>{formatDate(thread.createdAt, { withTime: true })}</small>
                          </div>
                        </div>
                        {thread.canDelete && (
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            onClick={() => deletePost(thread._id)}
                            aria-label="Delete question"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      <p className="extra-card__body">{thread.body}</p>

                      {(thread.replies?.length > 0 || replyTo === thread._id) && (
                        <div className="qa-replies">
                          {(thread.replies || []).map((reply) => (
                            <div key={reply._id}>
                              <div className="extra-card__head">
                                <div className="extra-card__who">
                                  <Avatar name={reply.author?.name || 'Learner'} src={reply.author?.avatarUrl} size="xs" />
                                  <div>
                                    <strong>
                                      {reply.author?.name || 'Forma learner'}
                                      {reply.author?.role === 'educator' ? ' · Educator' : ''}
                                    </strong>
                                    <small>{formatDate(reply.createdAt, { withTime: true })}</small>
                                  </div>
                                </div>
                                {reply.canDelete && (
                                  <button
                                    type="button"
                                    className="icon-btn icon-btn--danger"
                                    onClick={() => deletePost(reply._id, thread._id)}
                                    aria-label="Delete reply"
                                  >
                                    <Trash2 size={14} aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                              <p className="extra-card__body">{reply.body}</p>
                            </div>
                          ))}
                          {replyTo === thread._id && (
                            <div className="qa-reply-form">
                              <input
                                className="input input--sm"
                                value={replyText}
                                onChange={(event) => setReplyText(event.target.value)}
                                placeholder="Write a reply…"
                                maxLength={3000}
                                aria-label="Your reply"
                              />
                              <button
                                type="button"
                                className="btn btn--dark btn--sm"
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
                          className="link-btn"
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
                  <button
                    type="button"
                    className={`btn btn--ghost btn--block wishlist-toggle ${wishlisted ? 'is-saved' : ''}`}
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

                  <button
                    type="button"
                    className={`btn btn--ghost btn--block wishlist-toggle ${wishlisted ? 'is-saved' : ''}`}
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

          <div className="extra-form">
            <label className="field-label" htmlFor="coupon-code">
              <span className="inline-icon"><Ticket size={15} aria-hidden="true" /> Coupon code</span>
              <span className="label-hint">Optional</span>
            </label>
            <div className="coupon-form">
              <input
                id="coupon-code"
                className="input input--sm"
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
                className="btn btn--soft btn--sm"
                onClick={applyCoupon}
                disabled={couponChecking || !couponInput.trim()}
              >
                {couponChecking ? 'Checking…' : 'Apply'}
              </button>
            </div>
            {couponError && (
              <p className="form-alert" style={{ marginBottom: 0 }} role="alert">{couponError}</p>
            )}
            {coupon && (
              <p className="hint">
                Coupon <strong>{coupon.code}</strong> applied: {coupon.percentOff}% off.{' '}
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

          <div className="checkout__rows">
            <div><span>Course price</span><span>{formatPrice(course.price)}</span></div>
            {coupon && (
              <div>
                <span>Discount ({coupon.percentOff}%)</span>
                <span>−{formatPrice(Math.max(0, course.price - finalPrice))}</span>
              </div>
            )}
            <div><span>Taxes</span><span>$0</span></div>
            <div className="checkout__total"><span>Total due today</span><strong>{formatPrice(finalPrice)}</strong></div>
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
              {enrolling ? 'Enrolling…' : `Pay ${formatPrice(finalPrice)} (demo)`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
