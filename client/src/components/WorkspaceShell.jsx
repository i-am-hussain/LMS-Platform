import { Link } from 'react-router-dom';
import { Award, Bookmark, BookOpen, LayoutDashboard, Plus, Search, Settings, User, Wallet } from 'lucide-react';
import Avatar from './Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const sideLabel = 'px-2.5 pb-1 pt-4 text-[0.62rem] font-bold uppercase tracking-[0.1em] text-muted-2 first:pt-1';
const sideLink =
  'flex items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[0.86rem] font-semibold text-muted no-underline transition-colors hover:bg-surface-soft hover:text-ink';

/**
 * App-style frame used by the learner dashboard and the educator studio.
 * The global site header stays above it; this adds the left navigation and top bar.
 */
export default function WorkspaceShell({ role = 'student', title, children }) {
  const { user } = useAuth();
  const isEducator = role === 'educator';

  return (
    <div className="grid min-h-[calc(100vh-72px)] grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)]">
      <aside
        className="sticky top-[72px] hidden h-[calc(100vh-72px)] flex-col overflow-y-auto border-r border-line bg-surface p-4 lg:flex"
        aria-label={isEducator ? 'Educator studio navigation' : 'Learning navigation'}
      >
        <p className={sideLabel}>{isEducator ? 'Studio' : 'Learning'}</p>
        <Link to={isEducator ? '/educator' : '/dashboard'} className={`${sideLink} bg-primary-soft text-primary-dark hover:bg-primary-soft hover:text-primary-dark`}>
          <LayoutDashboard size={18} aria-hidden="true" />
          Overview
        </Link>
        {isEducator ? (
          <>
            <a href="#courses" className={sideLink}><BookOpen size={18} aria-hidden="true" /> My courses</a>
            <a href="#recent" className={sideLink}><User size={18} aria-hidden="true" /> Students</a>
            <a href="#recent" className={sideLink}><Wallet size={18} aria-hidden="true" /> Earnings</a>
            <Link to="/educator/courses/new" className={sideLink}><Plus size={18} aria-hidden="true" /> New course</Link>
          </>
        ) : (
          <>
            <a href="#courses" className={sideLink}><BookOpen size={18} aria-hidden="true" /> My courses</a>
            <a href="#wishlist" className={sideLink}><Bookmark size={18} aria-hidden="true" /> Wishlist</a>
            <a href="#certificates" className={sideLink}><Award size={18} aria-hidden="true" /> Certificates</a>
            <Link to="/courses" className={sideLink}><Search size={18} aria-hidden="true" /> Browse courses</Link>
          </>
        )}
        <p className={sideLabel}>Account</p>
        <Link to="/account" className={sideLink}><User size={18} aria-hidden="true" /> Profile</Link>
        <Link to="/account" className={sideLink}><Settings size={18} aria-hidden="true" /> Settings</Link>

        <div className="mt-auto rounded-xl border border-line bg-surface-soft p-4">
          {isEducator ? (
            <>
              <strong className="block text-[0.85rem] font-bold text-ink">Grow your audience</strong>
              <p className="mb-3 mt-1.5 text-[0.78rem] leading-[1.55] text-muted">
                Courses with a free preview lesson get more enrollments.
              </p>
              <Link to="/educator/courses/new" className="btn btn-primary btn-sm btn-block">Add a course</Link>
            </>
          ) : (
            <>
              <strong className="block text-[0.85rem] font-bold text-ink">Keep your streak going</strong>
              <p className="mb-3 mt-1.5 text-[0.78rem] leading-[1.55] text-muted">
                Small steps add up. Pick up your next lesson today.
              </p>
              <Link to="/courses" className="btn btn-primary btn-sm btn-block">Find a course</Link>
            </>
          )}
        </div>
      </aside>

      <div className="min-w-0">
        <div className="flex h-14 items-center gap-3 border-b border-line bg-surface px-4 sm:px-6 lg:px-8">
          <span className="truncate font-heading text-[0.98rem] font-bold text-ink">{title}</span>
          <Link
            to="/courses"
            className="ml-auto hidden items-center gap-2 rounded-[9px] border border-line bg-surface-soft px-3 py-1.5 text-[0.8rem] text-muted no-underline transition-colors hover:border-line-strong hover:text-ink md:inline-flex"
          >
            <Search size={15} aria-hidden="true" />
            {isEducator ? 'Search courses or students' : 'Search my courses'}
          </Link>
          <Link to="/account" className="ml-auto rounded-full md:ml-0" aria-label="Open account">
            <Avatar name={user?.name || 'Forma learner'} src={user?.avatarUrl} size="sm" />
          </Link>
        </div>
        <div className="p-4 sm:p-6 lg:p-8">{children}</div>
      </div>
    </div>
  );
}
