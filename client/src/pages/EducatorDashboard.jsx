import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  ExternalLink,
  Layers,
  Pencil,
  Plus,
  Presentation,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Avatar from '../components/Avatar.jsx';
import MediaImage from '../components/MediaImage.jsx';
import Modal from '../components/Modal.jsx';
import MonthlyChart from '../components/MonthlyChart.jsx';
import WorkspaceShell from '../components/WorkspaceShell.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { firstName, formatDate, formatPrice } from '../utils/format.js';

const ONBOARDING_STEPS = [
  ['01', 'Shape your course', 'Add a title, description and a thumbnail that sets the tone.'],
  ['02', 'Add video lessons', 'Upload lessons straight to ImageKit or paste existing video links.'],
  ['03', 'Publish and track', 'Set your price, publish, then watch enrollments and earnings here.'],
];

export default function EducatorDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api('/educator/overview')
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load your studio.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api(`/courses/${deleteTarget._id}`, { method: 'DELETE' });
      toast.success('Course deleted.');
      setDeleteTarget(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(err.message || 'Could not delete the course.');
      setDeleteTarget(null);
      setReloadKey((key) => key + 1);
    } finally {
      setDeleting(false);
    }
  };

  const stats = data?.stats;

  return (
    <>
    <WorkspaceShell role="educator" title="Educator studio">
      <div className="container studio-page">
        <header className="page-head">
          <div>
            <span className="eyebrow">Educator studio</span>
            <h1>Welcome back, {firstName(user?.name)}.</h1>
            <p>Here is how your courses, students and earnings are doing.</p>
          </div>
          <Link to="/educator/courses/new" className="btn btn--dark">
            <Plus size={17} aria-hidden="true" /> New course
          </Link>
        </header>

        {loading && <PageLoader label="Loading your studio…" />}

        {!loading && error && (
          <div className="inline-error">
            <div>
              <strong>Your studio could not load.</strong>
              <p>{error}</p>
            </div>
            <button type="button" className="btn btn--dark btn--sm" onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </button>
          </div>
        )}

        {!loading && !error && data && data.stats.totalCourses === 0 && (
          <div className="empty-card empty-card--wide studio-empty">
            <span className="empty-card__icon"><Presentation size={27} aria-hidden="true" /></span>
            <h2>Turn what you know into a course.</h2>
            <p>
              Build a course with video lessons, set a price, and publish when it is ready. Students, progress and
              earnings will show up here.
            </p>
            <Link to="/educator/courses/new" className="btn btn--dark btn--lg">
              Create your first course <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <div className="studio-empty__steps">
              {ONBOARDING_STEPS.map(([number, title, text]) => (
                <div className="studio-empty__step" key={number}>
                  <span>{number}</span>
                  <strong>{title}</strong>
                  <p>{text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && !error && data && data.stats.totalCourses > 0 && (
          <>
            <div className="stat-grid stat-grid--four">
              <div className="stat-card stat-card--lime">
                <span className="stat-card__icon"><Wallet size={20} aria-hidden="true" /></span>
                <div>
                  <span className="stat-card__label">Total earnings</span>
                  <strong>{formatPrice(stats.totalRevenue)}</strong>
                  <small>From demo checkouts</small>
                </div>
              </div>
              <div className="stat-card stat-card--sky">
                <span className="stat-card__icon"><Users size={20} aria-hidden="true" /></span>
                <div>
                  <span className="stat-card__label">Students</span>
                  <strong>{stats.totalStudents}</strong>
                  <small>{stats.totalEnrollments} total enrollments</small>
                </div>
              </div>
              <div className="stat-card stat-card--peach">
                <span className="stat-card__icon"><Layers size={20} aria-hidden="true" /></span>
                <div>
                  <span className="stat-card__label">Courses</span>
                  <strong>{stats.totalCourses}</strong>
                  <small>{stats.publishedCount} published · {stats.draftCount} draft</small>
                </div>
              </div>
              <div className="stat-card stat-card--sand">
                <span className="stat-card__icon"><TrendingUp size={20} aria-hidden="true" /></span>
                <div>
                  <span className="stat-card__label">Avg. completion</span>
                  <strong>{stats.avgCompletion}%</strong>
                  <small>{stats.completionRate}% of students finished</small>
                </div>
              </div>
            </div>

            <div className="studio-top">
              <section className="panel chart-panel">
                <div className="panel__head">
                  <div>
                    <span className="eyebrow">Earnings</span>
                    <h2>Last 6 months</h2>
                  </div>
                  <span className="panel__hint">Demo checkout revenue</span>
                </div>
                <MonthlyChart data={data.monthly} />
              </section>

              <section className="panel recent-panel" id="recent">
                <div className="panel__head">
                  <div>
                    <span className="eyebrow">Activity</span>
                    <h2>Recent enrollments</h2>
                  </div>
                </div>
                {data.recentEnrollments.length === 0 ? (
                  <div className="mini-empty">
                    <Users size={22} aria-hidden="true" />
                    <p>No enrollments yet. Publish a course and share its page to get your first student.</p>
                  </div>
                ) : (
                  <div className="recent-list">
                    {data.recentEnrollments.map((item) => (
                      <div className="recent-item" key={item._id}>
                        <Avatar name={item.student?.name} src={item.student?.avatarUrl} size="sm" />
                        <div className="recent-item__who">
                          <strong>{item.student?.name || 'Student'}</strong>
                          <span>{item.course.title}</span>
                        </div>
                        <div className="recent-item__meta">
                          <strong>{item.amountPaid > 0 ? formatPrice(item.amountPaid) : 'Free'}</strong>
                          <span>{formatDate(item.enrolledAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <section className="panel studio-courses-panel" id="courses">
              <div className="panel__head">
                <div>
                  <span className="eyebrow">Your courses</span>
                  <h2>Manage and measure</h2>
                </div>
                <Link to="/educator/courses/new" className="btn btn--soft btn--sm">
                  <Plus size={16} aria-hidden="true" /> Add course
                </Link>
              </div>

              <div className="studio-courses">
                <div className="studio-courses__head" aria-hidden="true">
                  <span>Course</span>
                  <span>Students</span>
                  <span>Earnings</span>
                  <span>Avg. progress</span>
                  <span>Actions</span>
                </div>

                {data.courses.map((course) => (
                  <div className="studio-row" key={course._id}>
                    <div className="studio-row__course">
                      <Link
                        to={course.status === 'published' ? `/courses/${course._id}` : `/educator/courses/${course._id}/edit`}
                        className="studio-row__thumb"
                        aria-label={`Open ${course.title}`}
                      >
                        <MediaImage src={course.thumbnailUrl} alt="" className="studio-row__img" width={160} height={90} />
                      </Link>
                      <div className="studio-row__title">
                        <Link to={`/educator/courses/${course._id}/edit`}><strong>{course.title}</strong></Link>
                        <div className="studio-row__tags">
                          <span className={`status-badge status-badge--${course.status}`}>
                            {course.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                          <span>{course.price > 0 ? formatPrice(course.price) : 'Free'}</span>
                          <span>· {course.lessonCount} {course.lessonCount === 1 ? 'lesson' : 'lessons'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="studio-row__cell" data-label="Students">
                      <strong>{course.enrollmentCount}</strong>
                    </div>
                    <div className="studio-row__cell" data-label="Earnings">
                      <strong>{formatPrice(course.revenue)}</strong>
                    </div>
                    <div className="studio-row__cell studio-row__progress" data-label="Avg. progress">
                      <div className="progress progress--sm">
                        <span style={{ width: `${course.avgProgress}%` }} />
                      </div>
                      <small>{course.avgProgress}%</small>
                    </div>

                    <div className="studio-row__actions">
                      <Link
                        to={`/educator/courses/${course._id}/analytics`}
                        className="icon-btn"
                        title="Course analytics"
                        aria-label={`Analytics for ${course.title}`}
                      >
                        <BarChart3 size={17} aria-hidden="true" />
                      </Link>
                      <Link
                        to={`/educator/courses/${course._id}/edit`}
                        className="icon-btn"
                        title="Edit course"
                        aria-label={`Edit ${course.title}`}
                      >
                        <Pencil size={17} aria-hidden="true" />
                      </Link>
                      {course.status === 'published' && (
                        <Link
                          to={`/courses/${course._id}`}
                          className="icon-btn"
                          title="View public course page"
                          aria-label={`View public page for ${course.title}`}
                        >
                          <ExternalLink size={17} aria-hidden="true" />
                        </Link>
                      )}
                      <button
                        type="button"
                        className="icon-btn icon-btn--danger"
                        title={course.enrollmentCount > 0 ? 'Students are enrolled. Unpublish the course instead of deleting it.' : 'Delete course'}
                        aria-label={`Delete ${course.title}`}
                        disabled={course.enrollmentCount > 0}
                        onClick={() => setDeleteTarget(course)}
                      >
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
      </WorkspaceShell>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title="Delete this course?"
      >
        {deleteTarget && (
          <div className="confirm-dialog">
            <p>
              <strong>{deleteTarget.title}</strong> will be removed from your studio. This cannot be undone. Courses
              with enrolled students cannot be deleted.
            </p>
            <div className="confirm-dialog__actions">
              <button type="button" className="btn btn--ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>
                Keep course
              </button>
              <button type="button" className="btn btn--danger" onClick={confirmDelete} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete course'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
