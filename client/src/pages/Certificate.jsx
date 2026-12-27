import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Award, Printer } from "lucide-react";
import { api } from "../api/client.js";
import { LogoMark } from "../components/Logo.jsx";
import { PageLoader } from "../components/Spinner.jsx";
import { formatDate } from "../utils/format.js";

export default function Certificate() {
  const { courseId } = useParams();
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api(`/certificates/${courseId}`)
      .then((data) => {
        if (active) setCertificate(data.certificate);
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load this certificate.");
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
        <span className="empty-card__icon">
          <Award size={26} aria-hidden="true" />
        </span>
        <h1>No certificate yet.</h1>
        <p>
          {error ||
            "Complete every lesson in the course to earn your certificate."}
        </p>
        <div className="state-box__actions">
          <Link to="/dashboard" className="btn btn--dark">
            Back to my learning
          </Link>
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
          <button
            type="button"
            className="btn btn--dark"
            onClick={() => window.print()}
          >
            <Printer size={16} aria-hidden="true" /> Print or save as PDF
          </button>
        </div>

        <div className="certificate-stage">
          <article className="certificate-sheet">
            <span className="certificate-sheet__orb" aria-hidden="true" />

            <div className="certificate-sheet__inner">
              <div className="certificate-sheet__brand">
                <LogoMark size={48} />
                <span className="certificate-sheet__word">forma.</span>
              </div>

              <p className="certificate-sheet__eyebrow">
                Certificate of completion
              </p>
              <p className="certificate-sheet__lead">This certifies that</p>

              <div className="certificate-sheet__name">
                {certificate.student.name}
              </div>

              <p className="certificate-sheet__text">
                has successfully completed the course
              </p>
              <div className="certificate-sheet__title">
                {certificate.course.title}
              </div>

              <p className="certificate-sheet__note">
                Hands-on lessons, real projects and a final assessment,
                completed at the learner&apos;s own pace.
              </p>

              <dl className="certificate-sheet__meta">
                <div>
                  <dt>Date issued</dt>
                  <dd>
                    {formatDate(
                      certificate.issuedAt || certificate.completedAt,
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Instructor</dt>
                  <dd>
                    {certificate.course.educator?.name || "Forma educator"}
                  </dd>
                </div>
                <div>
                  <dt>Certificate ID</dt>
                  <dd>{certificate.code}</dd>
                </div>
              </dl>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
