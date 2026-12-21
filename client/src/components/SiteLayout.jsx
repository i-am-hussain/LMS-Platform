import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';

export default function SiteLayout() {
  const location = useLocation();
  const learningPage = location.pathname.startsWith('/learn/');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="site">
      <Navbar />
      <main className={`site-main ${learningPage ? 'site-main--learning' : ''}`}>
        <Outlet />
      </main>
      {!learningPage && <Footer />}
    </div>
  );
}
