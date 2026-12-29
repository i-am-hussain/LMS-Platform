import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bookmark, ChevronDown, GraduationCap, LayoutDashboard, LogOut, Menu, Moon, Presentation, Sun, User, X } from 'lucide-react';
import Logo from './Logo.jsx';
import Avatar from './Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const navLink = ({ isActive }) =>
  `whitespace-nowrap py-1.5 text-[0.88rem] font-semibold no-underline transition-colors ${
    isActive ? 'font-bold text-ink shadow-[inset_0_-2px_0_var(--primary)]' : 'text-muted hover:text-ink'
  }`;

const menuItem =
  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left font-sans text-[0.85rem] font-semibold text-ink no-underline transition-colors hover:bg-surface-soft';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const isDark = theme === 'dark';
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setMobileOpen(false);
    toast.info('You are logged out. See you soon.');
    navigate('/');
  };

  const primaryLink = user?.role === 'educator'
    ? { to: '/educator', label: 'Educator studio' }
    : { to: '/dashboard', label: 'My learning' };

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/[0.92] backdrop-blur-[14px] dark:bg-[rgba(11,17,32,0.92)] print:hidden">
      <div className="wrap flex h-[62px] items-center gap-2 sm:h-[72px] sm:gap-4 min-[961px]:gap-7">
        <Logo />

        <nav className="ml-1.5 hidden items-center gap-6 min-[961px]:flex" aria-label="Main navigation">
          <NavLink to="/courses" className={navLink}>
            Browse courses
          </NavLink>
          {user ? (
            <NavLink to={primaryLink.to} className={navLink}>
              {primaryLink.label}
            </NavLink>
          ) : (
            <>
              <NavLink to="/register?role=educator" className={navLink}>
                Teach on Forma
              </NavLink>
              <a href="/#how-it-works" className="whitespace-nowrap py-1.5 text-[0.88rem] font-semibold text-muted no-underline transition-colors hover:text-ink">
                How it works
              </a>
            </>
          )}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            className="icon-btn size-[38px] sm:size-9"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
          >
            {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-line bg-surface py-1 pl-1 pr-1 text-[0.84rem] font-semibold text-ink transition-shadow hover:shadow-[var(--shadow-sm)] sm:pr-2.5"
                onClick={() => setMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="Open account menu"
              >
                <Avatar name={user.name} src={user.avatarUrl} size="sm" />
                <span className="hidden sm:inline">{user.name.split(' ')[0]}</span>
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className={`hidden text-muted transition-transform sm:block ${menuOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {menuOpen && (
                <div
                  className="fixed inset-x-4 top-[66px] z-[60] rounded-[14px] border border-line bg-surface p-2 shadow-[var(--shadow-lg)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+10px)] sm:w-[260px]"
                  role="menu"
                >
                  <div className="mb-1.5 flex flex-col gap-0.5 border-b border-line px-2.5 pb-3 pt-2.5">
                    <strong className="truncate font-heading text-[0.95rem] font-bold leading-tight text-ink">{user.name}</strong>
                    <span className="truncate text-[0.74rem] text-muted">{user.email}</span>
                    <span className="role-chip mt-1.5">{user.role === 'educator' ? 'Educator' : 'Student'}</span>
                  </div>
                  {user.role === 'educator' ? (
                    <Link to="/educator" className={menuItem} role="menuitem">
                      <Presentation size={17} aria-hidden="true" /> Educator studio
                    </Link>
                  ) : (
                    <Link to="/dashboard" className={menuItem} role="menuitem">
                      <GraduationCap size={17} aria-hidden="true" /> My learning
                    </Link>
                  )}
                  <Link to="/courses" className={menuItem} role="menuitem">
                    <LayoutDashboard size={17} aria-hidden="true" /> Browse courses
                  </Link>
                  <Link to="/dashboard#wishlist" className={menuItem} role="menuitem">
                    <Bookmark size={17} aria-hidden="true" /> Wishlist
                  </Link>
                  <Link to="/account" className={menuItem} role="menuitem">
                    <User size={17} aria-hidden="true" /> My account
                  </Link>
                  <button
                    type="button"
                    className={`${menuItem} text-danger`}
                    onClick={handleLogout}
                    role="menuitem"
                  >
                    <LogOut size={17} aria-hidden="true" /> Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                to="/login"
                state={{ from: `${location.pathname}${location.search}` }}
                className="btn btn-ghost btn-sm hidden sm:inline-flex max-sm:px-2.5 max-sm:py-1.5 max-sm:text-[0.74rem]"
              >
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm max-sm:px-2.5 max-sm:py-1.5 max-sm:text-[0.74rem]">
                Join Forma
              </Link>
            </>
          )}

          <button
            type="button"
            className="icon-btn size-[38px] min-[961px]:hidden"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="absolute inset-x-0 top-full border-t border-line bg-surface shadow-[var(--shadow-md)] min-[961px]:hidden">
          <div className="wrap flex flex-col py-1.5 pb-4">
            <NavLink to="/courses" className="border-b border-line py-3 text-[0.95rem] font-semibold text-ink last:border-b-0">
              Browse courses
            </NavLink>
            {user ? (
              <>
                <NavLink to={primaryLink.to} className="border-b border-line py-3 text-[0.95rem] font-semibold text-ink last:border-b-0">
                  {primaryLink.label}
                </NavLink>
                <NavLink to="/account" className="border-b border-line py-3 text-[0.95rem] font-semibold text-ink last:border-b-0">
                  My account
                </NavLink>
                <button
                  type="button"
                  className="border-b border-line py-3 text-left text-[0.95rem] font-semibold text-danger last:border-b-0"
                  onClick={handleLogout}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/register?role=educator" className="border-b border-line py-3 text-[0.95rem] font-semibold text-ink last:border-b-0">
                  Teach on Forma
                </NavLink>
                <a href="/#how-it-works" className="border-b border-line py-3 text-[0.95rem] font-semibold text-ink last:border-b-0">
                  How it works
                </a>
                <NavLink
                  to="/login"
                  state={{ from: `${location.pathname}${location.search}` }}
                  className="border-b border-line py-3 text-[0.95rem] font-semibold text-ink last:border-b-0"
                >
                  Log in
                </NavLink>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
