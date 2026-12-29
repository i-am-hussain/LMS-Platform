import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="wrap py-16 pb-20 text-center sm:py-[70px] sm:pb-24">
      <span className="mb-[-6px] block font-heading text-[clamp(5rem,14vw,9rem)] font-extrabold leading-none tracking-[-0.05em] text-[#e3ebfb] dark:text-white/10">
        404
      </span>
      <span className="empty-icon mx-auto">
        <Compass size={27} aria-hidden="true" />
      </span>
      <h1 className="mx-auto mb-1.5 mt-3 max-w-[620px] font-heading text-[clamp(1.6rem,3vw,2.2rem)] font-extrabold leading-tight tracking-[-0.03em] text-ink">
        This page took a different course.
      </h1>
      <p className="mx-auto max-w-[480px] text-[0.9rem] leading-[1.6] text-muted">
        The link may be old, or the page may have moved. Let’s get you back to something worth learning.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2.5">
        <Link to="/" className="btn btn-primary">
          <ArrowLeft size={17} aria-hidden="true" /> Back to home
        </Link>
        <Link to="/courses" className="btn btn-ghost">Browse courses</Link>
      </div>
    </div>
  );
}
