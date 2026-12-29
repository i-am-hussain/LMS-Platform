import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const colTitle = 'mb-1 font-sans text-[0.66rem] font-bold uppercase tracking-[0.1em] text-white/45';
const colLink = 'text-[0.84rem] text-white/80 transition-colors hover:text-white';
const colMuted = 'text-[0.82rem] text-white/55';

export default function Footer() {
  const { user } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 bg-[#0d172b] pb-6 pt-14 text-white/70 max-sm:mt-14 max-sm:pt-12 print:hidden">
      <div className="wrap grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.15fr] lg:gap-10">
        <div>
          <Logo light />
          <p className="mt-4 max-w-[310px] text-[0.84rem] leading-[1.7] text-white/60">
            Practical online courses for people who want to make things. Learn at your pace. Teach what you know.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2.5">
          <h3 className={colTitle}>Learn</h3>
          <Link to="/courses" className={colLink}>Browse courses</Link>
          <Link to="/courses?sort=popular" className={colLink}>Popular courses</Link>
          <Link to="/courses?price=free" className={colLink}>Free courses</Link>
          <Link to="/dashboard" className={colLink}>My learning</Link>
        </div>
        <div className="flex flex-col items-start gap-2.5">
          <h3 className={colTitle}>Teach</h3>
          <Link to={user?.role === 'educator' ? '/educator/courses/new' : '/register?role=educator'} className={colLink}>
            Become an educator
          </Link>
          <Link to="/educator" className={colLink}>Educator studio</Link>
          <Link to="/#how-it-works" className={colLink}>How Forma works</Link>
        </div>
        <div className="flex flex-col items-start gap-2.5">
          <h3 className={colTitle}>Good to know</h3>
          <span className={colMuted}>Self-paced lessons</span>
          <span className={colMuted}>Progress tracking</span>
          <span className={colMuted}>ImageKit video streaming</span>
          <span className={colMuted}>Demo checkout for paid courses</span>
        </div>
      </div>
      <div className="wrap mt-10 flex flex-wrap justify-between gap-x-6 gap-y-2.5 border-t border-white/10 pt-5 text-[0.74rem] text-white/45 max-sm:mt-8">
        <span>© {year} Forma Learning. All rights reserved.</span>
        <span>Built as a full-stack learning platform with React, Express, MongoDB and ImageKit.</span>
      </div>
    </footer>
  );
}
