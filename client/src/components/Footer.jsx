import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Footer() {
  const { user } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Logo light />
          <p>Practical online courses for people who want to make things. Learn at your pace. Teach what you know.</p>
        </div>
        <div className="footer__col">
          <h3>Learn</h3>
          <Link to="/courses">Browse courses</Link>
          <Link to="/courses?sort=popular">Popular courses</Link>
          <Link to="/courses?price=free">Free courses</Link>
          <Link to="/dashboard">My learning</Link>
        </div>
        <div className="footer__col">
          <h3>Teach</h3>
          <Link to={user?.role === 'educator' ? '/educator/courses/new' : '/register?role=educator'}>
            Become an educator
          </Link>
          <Link to="/educator">Educator studio</Link>
          <Link to="/#how-it-works">How Forma works</Link>
        </div>
        <div className="footer__col">
          <h3>Good to know</h3>
          <span className="footer__muted">Self-paced lessons</span>
          <span className="footer__muted">Progress tracking</span>
          <span className="footer__muted">ImageKit video streaming</span>
          <span className="footer__muted">Demo checkout for paid courses</span>
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© {year} Forma Learning. All rights reserved.</span>
        <span>Built as a full-stack learning platform with React, Express, MongoDB and ImageKit.</span>
      </div>
    </footer>
  );
}
