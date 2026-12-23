import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Award, Printer } from 'lucide-react';
import { api } from '../api/client.js';
import { PageLoader } from '../components/Spinner.jsx';
import { formatDate, formatDuration, pluralize } from '../utils/format.js';

export default function Certificate() {
  const { courseId } = useParams();
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api(`/certificates/${courseId}`)
      .then((data) => {
        if (active) setCertificate(data.certificate);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load this certificate.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseId]);

  if (loading) return <PageLoader label="Preparing your certificate…" />;

  if (error || !certificate) {
    return (
      <div className="container state-box">
        <span className="empty-card__icon"><Award size={26} aria-hidden="true" /></span>
        <h1>No certificate yet.</h1>
        <p>{error || 'Complete every lesson in the course to earn your certificate.'}</p>
        <div className="state-box__actions">
          <Link to="/dashboard" className="btn btn--dark">Back to my learning</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="certificate-page">
      <div className="container">
        <div className="certificate-actions">
          <Link to="/dashboard" className="btn btn--ghost">
            <ArrowLeft size={16} aria-hidden="true" /> Back to my learning
          </Link>
          <button type="button" className="btn btn--dark" onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" /> Print or save as PDF
          </button>
        </div>

        <article className="certificate-sheet">
          <span className="certificate-sheet__eyebrow">Certificate of completion</span>
          <h1>Forma</h1>
          <p>This certifies that</p>
          <div className="certificate-sheet__course">{certificate.student.name}</div>
          <p>has successfully completed the course</p>
          <div className="certificate-sheet__course">{certificate.course.title}</div>
          <div className="certificate-sheet__line" aria-hidden="true" />

          <dl className="certificate-sheet__meta">
            <div>
              <dt>Educator</dt>
              <dd>{certificate.course.educator?.name || 'Forma educator'}</dd>
            </div>
            <div>
              <dt>Completed on</dt>
              <dd>{formatDate(certificate.completedAt)}</dd>
            </div>
            <div>
              <dt>Course content</dt>
              <dd>
                {pluralize(certificate.course.lessonCount, 'lesson')} · {formatDuration(certificate.course.totalDuration)}
              </dd>
            </div>
          </dl>

          <p className="certificate-sheet__code">
            Certificate ID: {certificate.code} · Verify at /api/certificates/verify/{certificate.code}
          </p>
        </article>
      </div>
    </div>
  );
}
