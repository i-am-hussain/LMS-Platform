import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';

export default function SiteLayout() {
  const location = useLocation();
  const learningPage = location.pathname.startsWith('/learn/');
  const workspacePage = location.pathname === '/dashboard' || location.pathname === '/educator';

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="site">
      <Navbar />
      <main className={`site-main ${learningPage ? 'site-main--learning' : ''} ${workspacePage ? 'site-main--workspace' : ''}`}>
        <Outlet />
      </main>
      {!learningPage && !workspacePage && <Footer />}
    </div>
  );
}
