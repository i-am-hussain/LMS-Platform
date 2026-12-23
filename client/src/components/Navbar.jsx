import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Bookmark, ChevronDown, GraduationCap, LayoutDashboard, LogOut, Menu, Moon, Presentation, Sun, User, X } from 'lucide-react';
import Logo from './Logo.jsx';
import Avatar from './Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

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
    <header className="site-header">
      <div className="container nav">
        <Logo />

        <nav className="nav__links" aria-label="Main navigation">
          <NavLink to="/courses" className={({ isActive }) => `nav__link ${isActive ? 'is-active' : ''}`}>
            Browse courses
          </NavLink>
          {user ? (
            <NavLink to={primaryLink.to} className={({ isActive }) => `nav__link ${isActive ? 'is-active' : ''}`}>
              {primaryLink.label}
            </NavLink>
          ) : (
            <>
              <NavLink to="/register?role=educator" className="nav__link">
                Teach on Forma
              </NavLink>
              <a href="/#how-it-works" className="nav__link">
                How it works
              </a>
            </>
          )}
        </nav>

        <div className="nav__actions">
          <button
            type="button"
            className="icon-btn nav__theme"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
          >
            {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </button>
          {user ? (
            <div className="nav__user" ref={menuRef}>
              <button
                type="button"
                className="nav__profile"
                onClick={() => setMenuOpen((open) => !open)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <Avatar name={user.name} src={user.avatarUrl} size="sm" />
                <span className="nav__name">{user.name.split(' ')[0]}</span>
                <ChevronDown size={16} aria-hidden="true" className={menuOpen ? 'is-rotated' : ''} />
              </button>
              {menuOpen && (
                <div className="nav__menu" role="menu">
                  <div className="nav__menu-head">
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                    <span className="role-chip">{user.role === 'educator' ? 'Educator' : 'Student'}</span>
                  </div>
                  {user.role === 'educator' ? (
                    <Link to="/educator" className="nav__menu-item" role="menuitem">
                      <Presentation size={17} aria-hidden="true" /> Educator studio
                    </Link>
                  ) : (
                    <Link to="/dashboard" className="nav__menu-item" role="menuitem">
                      <GraduationCap size={17} aria-hidden="true" /> My learning
                    </Link>
                  )}
                  <Link to="/courses" className="nav__menu-item" role="menuitem">
                    <LayoutDashboard size={17} aria-hidden="true" /> Browse courses
                  </Link>
                  <Link to="/dashboard#wishlist" className="nav__menu-item" role="menuitem">
                    <Bookmark size={17} aria-hidden="true" /> Wishlist
                  </Link>
                  <Link to="/account" className="nav__menu-item" role="menuitem">
                    <User size={17} aria-hidden="true" /> My account
                  </Link>
                  <button type="button" className="nav__menu-item nav__menu-item--danger" onClick={handleLogout} role="menuitem">
                    <LogOut size={17} aria-hidden="true" /> Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" state={{ from: `${location.pathname}${location.search}` }} className="btn btn--ghost btn--sm nav__login">
                Log in
              </Link>
              <Link to="/register" className="btn btn--dark btn--sm">
                Join Forma
              </Link>
            </>
          )}
          <button
            type="button"
            className="nav__toggle"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="nav__mobile">
          <div className="container nav__mobile-inner">
            <NavLink to="/courses" className="nav__mobile-link">Browse courses</NavLink>
            {user ? (
              <NavLink to={primaryLink.to} className="nav__mobile-link">{primaryLink.label}</NavLink>
            ) : (
              <>
                <NavLink to="/register?role=educator" className="nav__mobile-link">Teach on Forma</NavLink>
                <a href="/#how-it-works" className="nav__mobile-link">How it works</a>
                <NavLink to="/login" state={{ from: `${location.pathname}${location.search}` }} className="nav__mobile-link">Log in</NavLink>
              </>
            )}
            {user && (
              <>
                <NavLink to="/account" className="nav__mobile-link">My account</NavLink>
                <button type="button" className="nav__mobile-link nav__mobile-link--button" onClick={handleLogout}>
                  Log out
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
