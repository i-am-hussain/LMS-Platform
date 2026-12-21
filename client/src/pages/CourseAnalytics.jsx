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
      <div className="container state-box">
        <span className="empty-card__icon"><BarChart3 size={26} aria-hidden="true" /></span>
        <h1>Analytics are not available.</h1>
        <p>{error || 'This course could not be found.'}</p>
        <div className="state-box__actions">
          <Link to="/educator" className="btn btn--dark">Back to educator studio</Link>
          <button type="button" className="btn btn--ghost" onClick={() => setReloadKey((key) => key + 1)}>Try again</button>
        </div>
      </div>
    );
  }

  const { course, stats, monthly, lessons, students } = data;

  return (
    <div className="studio-page analytics-page">
      <div className="container">
        <Link to="/educator" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" /> Back to educator studio
        </Link>

        <header className="page-head page-head--analytics">
          <div>
            <span className="eyebrow">Course analytics</span>
            <h1>{course.title}</h1>
            <div className="analytics-head__meta">
              <span className={`status-badge status-badge--${course.status}`}>
                {course.status === 'published' ? 'Published' : 'Draft'}
              </span>
              <span>{course.price > 0 ? formatPrice(course.price) : 'Free'}</span>
              <span>· {pluralize(course.lessonCount, 'lesson')}</span>
            </div>
          </div>
          <div className="page-head__actions">
            {course.status === 'published' && (
              <Link to={`/courses/${course._id}`} className="btn btn--ghost">View public page</Link>
            )}
            <Link to={`/educator/courses/${course._id}/edit`} className="btn btn--dark">
              <Pencil size={16} aria-hidden="true" /> Edit course
            </Link>
          </div>
        </header>

        <div className="stat-grid stat-grid--four">
          <div className="stat-card stat-card--lime">
            <span className="stat-card__icon"><Wallet size={20} aria-hidden="true" /></span>
            <div>
              <span className="stat-card__label">Revenue</span>
              <strong>{formatPrice(stats.revenue)}</strong>
              <small>From demo checkouts</small>
            </div>
          </div>
          <div className="stat-card stat-card--sky">
            <span className="stat-card__icon"><Users size={20} aria-hidden="true" /></span>
            <div>
              <span className="stat-card__label">Students</span>
              <strong>{stats.students}</strong>
              <small>{stats.completedStudents} completed the course</small>
            </div>
          </div>
          <div className="stat-card stat-card--peach">
            <span className="stat-card__icon"><CheckCircle2 size={20} aria-hidden="true" /></span>
            <div>
              <span className="stat-card__label">Completion rate</span>
              <strong>{stats.completionRate}%</strong>
              <small>{stats.completedStudents} of {stats.students} students</small>
            </div>
          </div>
          <div className="stat-card stat-card--sand">
            <span className="stat-card__icon"><TrendingUp size={20} aria-hidden="true" /></span>
            <div>
              <span className="stat-card__label">Avg. progress</span>
              <strong>{stats.avgProgress}%</strong>
              <small>Lessons completed on average</small>
            </div>
          </div>
        </div>

        <div className="analytics-grid">
          <section className="panel chart-panel">
            <div className="panel__head">
              <div>
                <span className="eyebrow">Revenue</span>
                <h2>Earnings over time</h2>
              </div>
              <span className="panel__hint">Last 6 months</span>
            </div>
            <MonthlyChart data={monthly} />
          </section>

          <section className="panel">
            <div className="panel__head">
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
              <div className="lesson-stats">
                {lessons.map((lesson) => (
                  <div className="lesson-stat" key={lesson._id}>
                    <div className="lesson-stat__top">
                      <span className="lesson-stat__num">{String(lesson.order).padStart(2, '0')}</span>
                      <strong>{lesson.title}</strong>
                      <span>{lesson.completedBy} of {stats.students} completed</span>
                    </div>
                    <div className="progress progress--sm">
                      <span style={{ width: `${lesson.completionRate}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="panel">
          <div className="panel__head">
            <div>
              <span className="eyebrow">Students</span>
              <h2>Everyone taking this course</h2>
            </div>
            {students.length > 0 && <span className="panel__hint">{pluralize(students.length, 'student')}</span>}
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
                        <div className="table-student">
                          <Avatar name={row.student?.name} src={row.student?.avatarUrl} size="sm" />
                          <div>
                            <strong>{row.student?.name || 'Student'}</strong>
                            <span>{row.student?.email || ''}</span>
                          </div>
                        </div>
                      </td>
                      <td>{formatDate(row.enrolledAt)}</td>
                      <td>
                        <div className="table-progress">
                          <div className="progress progress--sm">
                            <span style={{ width: `${row.progress}%` }} />
                          </div>
                          <span>{row.progress}%</span>
                        </div>
                      </td>
                      <td>{row.amountPaid > 0 ? formatPrice(row.amountPaid) : 'Free'}</td>
                      <td>
                        <span className={`status-badge ${row.progress === 100 ? 'status-badge--published' : 'status-badge--soft'}`}>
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
