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
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      {!learningPage && !workspacePage && <Footer />}
    </div>
  );
}
