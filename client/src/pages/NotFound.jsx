import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="container not-found">
      <span className="not-found__code">404</span>
      <span className="empty-card__icon"><Compass size={27} aria-hidden="true" /></span>
      <h1>This page took a different course.</h1>
      <p>The link may be old, or the page may have moved. Let’s get you back to something worth learning.</p>
      <div className="state-box__actions">
        <Link to="/" className="btn btn--dark"><ArrowLeft size={17} aria-hidden="true" /> Back to home</Link>
        <Link to="/courses" className="btn btn--ghost">Browse courses</Link>
      </div>
    </div>
  );
}
