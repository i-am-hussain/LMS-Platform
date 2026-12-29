import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Pencil,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../api/client.js';
import Avatar from '../components/Avatar.jsx';
import MonthlyChart from '../components/MonthlyChart.jsx';
import { PageLoader } from '../components/Spinner.jsx';
import { formatDate, formatPrice, pluralize } from '../utils/format.js';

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

export default function CourseAnalytics() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api(`/educator/courses/${id}/analytics`)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load course analytics.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  if (loading) return <PageLoader label="Loading course analytics…" />;

  if (error || !data) {
    return (
      <div className="wrap flex flex-col items-center gap-2.5 py-16 pb-20 text-center">
        <span className="empty-icon"><BarChart3 size={26} aria-hidden="true" /></span>
        <h1 className="font-heading text-[clamp(1.7rem,4vw,2.3rem)] font-extrabold text-ink">Analytics are not available.</h1>
        <p className="max-w-[520px] text-[0.9rem] text-muted">{error || 'This course could not be found.'}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2.5 max-sm:w-full max-sm:flex-col">
          <Link to="/educator" className="btn btn-primary">Back to educator studio</Link>
          <button type="button" className="btn btn-ghost" onClick={() => setReloadKey((key) => key + 1)}>Try again</button>
        </div>
      </div>
    );
  }

  const { course, stats, monthly, lessons, students } = data;

  return (
    <div className="bg-paper pb-14 pt-6">
      <div className="wrap">
        <Link to="/educator" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" /> Back to educator studio
        </Link>

        <header className="page-head">
          <div className="min-w-0">
            <span className="eyebrow">Course analytics</span>
            <h1 className="break-words">{course.title}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[0.82rem] text-muted">
              <span className={`status-badge status-badge-${course.status}`}>
                {course.status === 'published' ? 'Published' : 'Draft'}
              </span>
              <span>{course.price > 0 ? formatPrice(course.price) : 'Free'}</span>
              <span>· {pluralize(course.lessonCount, 'lesson')}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 max-sm:w-full max-sm:flex-col">
            {course.status === 'published' && (
              <Link to={`/courses/${course._id}`} className="btn btn-ghost">View public page</Link>
            )}
            <Link to={`/educator/courses/${course._id}/edit`} className="btn btn-primary">
              <Pencil size={16} aria-hidden="true" /> Edit course
            </Link>
          </div>
        </header>

        <div className="stat-grid">
          <StatCard
            tone="bg-success-soft text-success"
            icon={Wallet}
            label="Revenue"
            value={formatPrice(stats.revenue)}
            note="From demo checkouts"
          />
          <StatCard
            tone="bg-primary-soft text-primary"
            icon={Users}
            label="Students"
            value={stats.students}
            note={`${stats.completedStudents} completed the course`}
          />
          <StatCard
            tone="bg-[#fef3e2] text-[#b45309] dark:bg-[#3a2a1e] dark:text-[#fcd34d]"
            icon={CheckCircle2}
            label="Completion rate"
            value={`${stats.completionRate}%`}
            note={`${stats.completedStudents} of ${stats.students} students`}
          />
          <StatCard
            tone="bg-[#f3e8ff] text-[#7e22ce] dark:bg-[#2a2148] dark:text-[#c4b5fd]"
            icon={TrendingUp}
            label="Avg. progress"
            value={`${stats.avgProgress}%`}
            note="Lessons completed on average"
          />
        </div>

        <div className="mt-6 grid grid-cols-1 items-start gap-5 min-[1024px]:grid-cols-[1.15fr_0.85fr]">
          <section className="panel">
            <div className="panel-head">
              <div>
                <span className="eyebrow">Revenue</span>
                <h2>Earnings over time</h2>
              </div>
              <span className="panel-hint">Last 6 months</span>
            </div>
            <MonthlyChart data={monthly} />
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <span className="eyebrow">Lesson by lesson</span>
                <h2>Where students finish</h2>
              </div>
            </div>
            {lessons.length === 0 ? (
              <div className="mini-empty">
                <BarChart3 size={22} aria-hidden="true" />
                <p>Add lessons to your course to see lesson-level completion.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {lessons.map((lesson) => (
                  <div className="flex flex-col gap-2" key={lesson._id}>
                    <div className="flex flex-wrap items-center gap-2 text-[0.8rem]">
                      <span className="grid size-7 flex-none place-items-center rounded-full bg-primary-soft text-[0.66rem] font-bold text-primary-dark">
                        {String(lesson.order).padStart(2, '0')}
                      </span>
                      <strong className="min-w-0 flex-1 truncate text-ink">{lesson.title}</strong>
                      <span className="text-[0.74rem] text-muted">{lesson.completedBy} of {stats.students} completed</span>
                    </div>
                    <div className="progress progress-sm">
                      <span style={{ width: `${lesson.completionRate}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="panel mt-6">
          <div className="panel-head">
            <div>
              <span className="eyebrow">Students</span>
              <h2>Everyone taking this course</h2>
            </div>
            {students.length > 0 && <span className="panel-hint">{pluralize(students.length, 'student')}</span>}
          </div>

          {students.length === 0 ? (
            <div className="mini-empty">
              <Users size={22} aria-hidden="true" />
              <p>
                No students yet. {course.status === 'published'
                  ? 'Share your course page to get your first enrollment.'
                  : 'Publish the course from the editor so students can find it.'}
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Enrolled</th>
                    <th>Progress</th>
                    <th>Paid</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((row) => (
                    <tr key={row._id}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={row.student?.name} src={row.student?.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <strong className="block truncate text-[0.84rem] text-ink">{row.student?.name || 'Student'}</strong>
                            <span className="block truncate text-[0.74rem] text-muted">{row.student?.email || ''}</span>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap">{formatDate(row.enrolledAt)}</td>
                      <td>
                        <div className="flex min-w-[120px] items-center gap-2">
                          <div className="progress progress-sm flex-1">
                            <span style={{ width: `${row.progress}%` }} />
                          </div>
                          <span className="text-[0.76rem] text-muted">{row.progress}%</span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap">{row.amountPaid > 0 ? formatPrice(row.amountPaid) : 'Free'}</td>
                      <td>
                        <span className={`status-badge ${row.progress === 100 ? 'status-badge-published' : 'status-badge-soft'}`}>
                          {row.progress === 100 ? 'Completed' : 'In progress'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
