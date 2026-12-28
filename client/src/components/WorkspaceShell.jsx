import { Link } from 'react-router-dom';
import { Award, BarChart3, Bookmark, BookOpen, LayoutDashboard, Plus, Search, Settings, User, Wallet } from 'lucide-react';
import Avatar from './Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * App-style frame used by the learner dashboard and the educator studio.
 * The global site header stays above it; this adds the left navigation and top bar.
 */
export default function WorkspaceShell({ role = 'student', title, children }) {
  const { user } = useAuth();
  const isEducator = role === 'educator';

  return (
    <div className="ws">
      <aside className="ws-side" aria-label={isEducator ? 'Educator studio navigation' : 'Learning navigation'}>
        <div className="ws-side__label">{isEducator ? 'Studio' : 'Learning'}</div>
        <Link to={isEducator ? '/educator' : '/dashboard'} className="ws-link is-active">
          <LayoutDashboard size={18} aria-hidden="true" />
          Overview
        </Link>
        {isEducator ? (
          <>
            <a href="#courses" className="ws-link"><BookOpen size={18} aria-hidden="true" /> My courses</a>
            <a href="#recent" className="ws-link"><User size={18} aria-hidden="true" /> Students</a>
            <a href="#recent" className="ws-link"><Wallet size={18} aria-hidden="true" /> Earnings</a>
            <Link to="/educator/courses/new" className="ws-link"><Plus size={18} aria-hidden="true" /> New course</Link>
          </>
        ) : (
          <>
            <a href="#courses" className="ws-link"><BookOpen size={18} aria-hidden="true" /> My courses</a>
            <a href="#wishlist" className="ws-link"><Bookmark size={18} aria-hidden="true" /> Wishlist</a>
            <a href="#certificates" className="ws-link"><Award size={18} aria-hidden="true" /> Certificates</a>
            <Link to="/courses" className="ws-link"><Search size={18} aria-hidden="true" /> Browse courses</Link>
          </>
        )}
        <div className="ws-side__label">Account</div>
        <Link to="/account" className="ws-link"><User size={18} aria-hidden="true" /> Profile</Link>
        <Link to="/account" className="ws-link"><Settings size={18} aria-hidden="true" /> Settings</Link>

        <div className="ws-side__card">
          {isEducator ? (
            <>
              <strong>Grow your audience</strong>
              <p>Courses with a free preview lesson get more enrollments.</p>
              <Link to="/educator/courses/new" className="btn btn--sm btn--block">Add a course</Link>
            </>
          ) : (
            <>
              <strong>Keep your streak going</strong>
              <p>Small steps add up. Pick up your next lesson today.</p>
              <Link to="/courses" className="btn btn--sm btn--block">Find a course</Link>
            </>
          )}
        </div>
      </aside>

      <div className="ws-main">
        <div className="ws-top">
          <span className="ws-top__title">{title}</span>
          <Link to="/courses" className="ws-search">
            <Search size={16} aria-hidden="true" />
            {isEducator ? 'Search courses or students' : 'Search my courses'}
          </Link>
          {isEducator && (
            <Link to="/account" className="icon-btn ws-top__icon" aria-label="Account">
              <BarChart3 size={17} aria-hidden="true" />
            </Link>
          )}
          <Link to="/account" className="ws-top__avatar" aria-label="Open account">
            <Avatar name={user?.name || 'Forma learner'} src={user?.avatarUrl} size="sm" />
          </Link>
        </div>
        <div className="ws-content">{children}</div>
      </div>
    </div>
  );
}
