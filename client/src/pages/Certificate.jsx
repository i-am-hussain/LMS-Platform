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
      <div className="wrap flex flex-col items-center gap-2.5 py-16 pb-20 text-center">
        <span className="empty-icon">
          <Award size={26} aria-hidden="true" />
        </span>
        <h1 className="font-heading text-[clamp(1.7rem,4vw,2.3rem)] font-extrabold text-ink">No certificate yet.</h1>
        <p className="max-w-[520px] text-[0.9rem] text-muted">
          {error || "Complete every lesson in the course to earn your certificate."}
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2.5">
          <Link to="/dashboard" className="btn btn-primary">
            Back to my learning
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-paper py-7 print:min-h-0 print:bg-white print:p-0 sm:pb-20 sm:pt-10">
      <div className="wrap print:m-0 print:w-[297mm] print:max-w-none print:p-0">
        <div className="mb-5 flex flex-wrap justify-between gap-3 print:hidden">
          <Link to="/dashboard" className="btn btn-ghost">
            <ArrowLeft size={16} aria-hidden="true" /> Back to my learning
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.print()}
          >
            <Printer size={16} aria-hidden="true" /> Print or save as PDF
          </button>
        </div>

        <div className="@container mx-auto w-full max-w-[960px] print:w-[297mm] print:max-w-none">
          <article className="relative aspect-[297/210] w-full overflow-hidden rounded-2xl bg-[#f3efe3] text-[#10201b] shadow-[var(--shadow-md)] @max-[680px]:aspect-auto print:h-[210mm] print:w-[297mm] print:rounded-none print:shadow-none print:[print-color-adjust:exact]">
            <span
              className="pointer-events-none absolute -right-[6cqw] -top-[2cqw] size-[44cqw] rounded-full bg-[#16392d] @max-[680px]:-right-[78px] @max-[680px]:-top-[74px] @max-[680px]:size-[220px]"
              aria-hidden="true"
            />

            <div className="relative z-[1] flex h-full flex-col px-[7cqw] pb-[5.4cqw] pt-[6.4cqw] @max-[680px]:px-[22px] @max-[680px]:pb-6 @max-[680px]:pt-[26px]">
              <div className="flex items-center gap-[1.4cqw] @max-[680px]:gap-2.5 [&_svg]:size-[5.4cqw] @max-[680px]:[&_svg]:size-9 [&_svg_path]:fill-[#d8f36b]">
                <LogoMark size={48} />
                <span className="font-heading text-[4cqw] font-extrabold leading-none tracking-[-0.04em] text-[#10201b] @max-[680px]:text-[1.4rem]">
                  forma.
                </span>
              </div>

              <p className="mt-[6.6cqw] font-heading text-[1.55cqw] font-extrabold uppercase tracking-[0.14em] text-[#16392d] @max-[680px]:mt-7 @max-[680px]:text-[0.7rem]">
                Certificate of completion
              </p>
              <p className="mt-[1.6cqw] font-serif text-[3cqw] italic leading-[1.15] text-[#16392d] @max-[680px]:mt-2 @max-[680px]:text-[1.6rem]">
                This certifies that
              </p>

              <div className="mt-[5.6cqw] w-1/2 min-w-0 border-b-2 border-[#16392d] pb-[1.1cqw] font-heading text-[2.9cqw] font-bold leading-[1.2] tracking-[-0.01em] text-[#10201b] [overflow-wrap:anywhere] @max-[680px]:mt-[26px] @max-[680px]:w-full @max-[680px]:pb-2 @max-[680px]:text-[1.35rem]">
                {certificate.student.name}
              </div>

              <p className="mt-[1.7cqw] text-[2.05cqw] leading-[1.35] text-[#18241f] @max-[680px]:mt-3 @max-[680px]:text-[0.92rem]">
                has successfully completed the course
              </p>
              <div className="mt-[1.5cqw] flex min-h-[6.2cqw] w-[51%] items-center rounded-[1cqw] bg-[#d8f36b] px-[2cqw] py-[1.2cqw] font-heading text-[2.3cqw] font-bold leading-[1.25] tracking-[-0.01em] text-[#10201b] [overflow-wrap:anywhere] @max-[680px]:mt-2.5 @max-[680px]:min-h-0 @max-[680px]:w-full @max-[680px]:rounded-lg @max-[680px]:px-3 @max-[680px]:py-2.5 @max-[680px]:text-[1.05rem]">
                {certificate.course.title}
              </div>

              <p className="mt-[2.4cqw] max-w-[53%] text-[1.8cqw] leading-[1.5] text-[#66716b] @max-[680px]:mt-3.5 @max-[680px]:max-w-none @max-[680px]:text-[0.84rem]">
                Hands-on lessons, real projects and a final assessment,
                completed at the learner&apos;s own pace.
              </p>

              <dl className="mt-auto grid grid-cols-[1.1fr_1.1fr_1fr] gap-[2cqw] border-t border-[#10201b]/20 pt-[1.8cqw] text-left @max-[680px]:mt-[26px] @max-[680px]:grid-cols-1 @max-[680px]:gap-3 @max-[680px]:pt-4">
                <div className="min-w-0">
                  <dt className="font-heading text-[1.12cqw] font-extrabold uppercase tracking-[0.12em] text-[#66716b] @max-[680px]:text-[0.64rem]">
                    Date issued
                  </dt>
                  <dd className="mt-[0.5cqw] text-[1.65cqw] font-extrabold leading-[1.3] text-[#10201b] [overflow-wrap:anywhere] @max-[680px]:mt-0.5 @max-[680px]:text-[0.9rem]">
                    {formatDate(certificate.issuedAt || certificate.completedAt)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="font-heading text-[1.12cqw] font-extrabold uppercase tracking-[0.12em] text-[#66716b] @max-[680px]:text-[0.64rem]">
                    Instructor
                  </dt>
                  <dd className="mt-[0.5cqw] text-[1.65cqw] font-extrabold leading-[1.3] text-[#10201b] [overflow-wrap:anywhere] @max-[680px]:mt-0.5 @max-[680px]:text-[0.9rem]">
                    {certificate.course.educator?.name || "Forma educator"}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="font-heading text-[1.12cqw] font-extrabold uppercase tracking-[0.12em] text-[#66716b] @max-[680px]:text-[0.64rem]">
                    Certificate ID
                  </dt>
                  <dd className="mt-[0.5cqw] text-[1.65cqw] font-extrabold leading-[1.3] text-[#10201b] [overflow-wrap:anywhere] @max-[680px]:mt-0.5 @max-[680px]:text-[0.9rem]">
                    {certificate.code}
                  </dd>
                </div>
              </dl>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
