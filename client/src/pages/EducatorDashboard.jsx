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

const rowCell =
  'flex items-center gap-2 font-sans text-[0.82rem] before:text-[0.66rem] before:font-bold before:uppercase before:tracking-[0.06em] before:text-muted before:content-[attr(data-label)] min-[1024px]:block min-[1024px]:before:hidden';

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
        <header className="page-head">
          <div>
            <span className="eyebrow">Educator studio</span>
            <h1>Welcome back, {firstName(user?.name)}.</h1>
            <p>Here is how your courses, students and earnings are doing.</p>
          </div>
          <Link to="/educator/courses/new" className="btn btn-primary max-sm:w-full">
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
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </button>
          </div>
        )}

        {!loading && !error && data && data.stats.totalCourses === 0 && (
          <div className="empty-card py-14">
            <span className="empty-icon"><Presentation size={27} aria-hidden="true" /></span>
            <h2>Turn what you know into a course.</h2>
            <p>
              Build a course with video lessons, set a price, and publish when it is ready. Students, progress and
              earnings will show up here.
            </p>
            <Link to="/educator/courses/new" className="btn btn-primary btn-lg mt-2">
              Create your first course <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <div className="mt-7 grid w-full grid-cols-1 gap-3 text-left min-[720px]:grid-cols-3">
              {ONBOARDING_STEPS.map(([number, title, text]) => (
                <div className="rounded-xl border border-line bg-surface-soft p-4" key={number}>
                  <span className="text-[0.66rem] font-bold uppercase tracking-[0.08em] text-primary-dark">{number}</span>
                  <strong className="mt-1 block text-[0.86rem] font-bold text-ink">{title}</strong>
                  <p className="mt-1 text-[0.78rem] leading-[1.55] text-muted">{text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && !error && data && data.stats.totalCourses > 0 && (
          <>
            <div className="stat-grid">
              <StatCard
                tone="bg-success-soft text-success"
                icon={Wallet}
                label="Total earnings"
                value={formatPrice(stats.totalRevenue)}
                note="From demo checkouts"
              />
              <StatCard
                tone="bg-primary-soft text-primary"
                icon={Users}
                label="Students"
                value={stats.totalStudents}
                note={`${stats.totalEnrollments} total enrollments`}
              />
              <StatCard
                tone="bg-[#fef3e2] text-[#b45309] dark:bg-[#3a2a1e] dark:text-[#fcd34d]"
                icon={Layers}
                label="Courses"
                value={stats.totalCourses}
                note={`${stats.publishedCount} published · ${stats.draftCount} draft`}
              />
              <StatCard
                tone="bg-[#f3e8ff] text-[#7e22ce] dark:bg-[#2a2148] dark:text-[#c4b5fd]"
                icon={TrendingUp}
                label="Avg. completion"
                value={`${stats.avgCompletion}%`}
                note={`${stats.completionRate}% of students finished`}
              />
            </div>

            <div className="mt-6 grid grid-cols-1 items-start gap-5 min-[1024px]:grid-cols-[1.15fr_0.85fr]">
              <section className="panel">
                <div className="panel-head">
                  <div>
                    <span className="eyebrow">Earnings</span>
                    <h2>Last 6 months</h2>
                  </div>
                  <span className="panel-hint">Demo checkout revenue</span>
                </div>
                <MonthlyChart data={data.monthly} />
              </section>

              <section className="panel" id="recent">
                <div className="panel-head">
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
                  <div className="flex flex-col">
                    {data.recentEnrollments.map((item) => (
                      <div className="flex items-center gap-3 border-b border-line-2 py-2.5 last:border-b-0 last:pb-0 first:pt-0" key={item._id}>
                        <Avatar name={item.student?.name} src={item.student?.avatarUrl} size="sm" />
                        <div className="min-w-0 flex-1">
                          <strong className="block truncate text-[0.84rem] text-ink">{item.student?.name || 'Student'}</strong>
                          <span className="block truncate text-[0.74rem] text-muted">{item.course.title}</span>
                        </div>
                        <div className="flex-none text-right">
                          <strong className="block text-[0.82rem] text-ink">{item.amountPaid > 0 ? formatPrice(item.amountPaid) : 'Free'}</strong>
                          <span className="text-[0.7rem] text-muted">{formatDate(item.enrolledAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <section className="panel mt-6" id="courses">
              <div className="panel-head">
                <div>
                  <span className="eyebrow">Your courses</span>
                  <h2>Manage and measure</h2>
                </div>
                <Link to="/educator/courses/new" className="btn btn-soft btn-sm">
                  <Plus size={16} aria-hidden="true" /> Add course
                </Link>
              </div>

              <div>
                <div
                  className="hidden gap-4 border-b border-line pb-2 text-[0.64rem] font-bold uppercase tracking-[0.06em] text-muted min-[1024px]:grid min-[1024px]:grid-cols-[minmax(0,2.2fr)_repeat(3,minmax(0,0.7fr))_auto]"
                  aria-hidden="true"
                >
                  <span>Course</span>
                  <span>Students</span>
                  <span>Earnings</span>
                  <span>Avg. progress</span>
                  <span className="text-right">Actions</span>
                </div>

                {data.courses.map((course) => (
                  <div
                    className="grid grid-cols-1 gap-3 border-b border-line-2 py-4 last:border-b-0 min-[721px]:grid-cols-2 min-[1024px]:grid-cols-[minmax(0,2.2fr)_repeat(3,minmax(0,0.7fr))_auto] min-[1024px]:items-center min-[1024px]:gap-4"
                    key={course._id}
                  >
                    <div className="flex min-w-0 items-center gap-3 min-[721px]:col-span-2 min-[1024px]:col-span-1">
                      <Link
                        to={course.status === 'published' ? `/courses/${course._id}` : `/educator/courses/${course._id}/edit`}
                        className="block h-[54px] w-24 flex-none overflow-hidden rounded-lg bg-[#dbe4f5] dark:bg-surface-soft"
                        aria-label={`Open ${course.title}`}
                      >
                        <MediaImage src={course.thumbnailUrl} alt="" className="size-full object-cover" width={160} height={90} />
                      </Link>
                      <div className="min-w-0">
                        <Link to={`/educator/courses/${course._id}/edit`} className="hover:text-primary-dark">
                          <strong className="line-clamp-2 text-[0.86rem] font-semibold text-ink">{course.title}</strong>
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.72rem] text-muted">
                          <span className={`status-badge status-badge-${course.status}`}>
                            {course.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                          <span>{course.price > 0 ? formatPrice(course.price) : 'Free'}</span>
                          <span>· {course.lessonCount} {course.lessonCount === 1 ? 'lesson' : 'lessons'}</span>
                        </div>
                      </div>
                    </div>

                    <div className={rowCell} data-label="Students">
                      <strong className="text-ink">{course.enrollmentCount}</strong>
                    </div>
                    <div className={rowCell} data-label="Earnings">
                      <strong className="text-ink">{formatPrice(course.revenue)}</strong>
                    </div>
                    <div className={`${rowCell} min-[721px]:col-span-2 min-[1024px]:col-span-1`} data-label="Avg. progress">
                      <div className="progress progress-sm min-w-0 flex-1 min-[1024px]:w-full">
                        <span style={{ width: `${course.avgProgress}%` }} />
                      </div>
                      <small className="flex-none text-[0.74rem] text-muted">{course.avgProgress}%</small>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 min-[721px]:col-span-2 min-[1024px]:col-span-1 min-[1024px]:justify-end">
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
                        className="icon-btn icon-btn-danger"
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
      </WorkspaceShell>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title="Delete this course?"
      >
        {deleteTarget && (
          <div className="flex flex-col gap-4">
            <p className="text-[0.88rem] leading-[1.6] text-text">
              <strong className="font-semibold text-ink">{deleteTarget.title}</strong> will be removed from your studio. This cannot be undone. Courses
              with enrolled students cannot be deleted.
            </p>
            <div className="flex flex-wrap justify-end gap-2.5 max-sm:flex-col-reverse">
              <button type="button" className="btn btn-ghost max-sm:w-full" onClick={() => setDeleteTarget(null)} disabled={deleting}>
                Keep course
              </button>
              <button type="button" className="btn btn-danger max-sm:w-full" onClick={confirmDelete} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete course'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
