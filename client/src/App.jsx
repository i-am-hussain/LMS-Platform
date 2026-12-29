import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ConfigProvider, useConfig } from './context/ConfigContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import MediaProvider from './components/MediaProvider.jsx';
import SiteLayout from './components/SiteLayout.jsx';
import { LogoMark } from './components/Logo.jsx';
import { RequireAuth, RequireRole } from './components/RouteGuards.jsx';
import Home from './pages/Home.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetail from './pages/CourseDetail.jsx';
import Learn from './pages/Learn.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import EducatorDashboard from './pages/EducatorDashboard.jsx';
import CourseEditor from './pages/CourseEditor.jsx';
import CourseAnalytics from './pages/CourseAnalytics.jsx';
import Account from './pages/Account.jsx';
import Certificate from './pages/Certificate.jsx';
import NotFound from './pages/NotFound.jsx';

function BootScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper p-7 text-center">
      <div className="grid place-items-center text-ink"><LogoMark size={52} /></div>
      <div className="h-[5px] w-[180px] overflow-hidden rounded-full bg-line">
        <span className="boot-bar block h-full w-[45%] rounded-full bg-primary" />
      </div>
      <p className="max-w-[460px] text-[0.9rem] text-muted">Opening Forma…</p>
    </div>
  );
}

function BootError({ message, onRetry }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper p-7 text-center">
      <div className="grid place-items-center text-ink"><LogoMark size={52} /></div>
      <h1 className="max-w-[520px] font-heading text-[clamp(1.5rem,3vw,2rem)] font-extrabold text-ink">
        We could not reach the Forma API.
      </h1>
      <p className="max-w-[460px] text-[0.9rem] text-muted">{message || 'Start the server, then try again.'}</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button>
    </div>
  );
}

function AppRoutes() {
  const { config, loading, error, reload } = useConfig();
  const { loading: authLoading } = useAuth();

  if (loading || authLoading) return <BootScreen />;
  if (!config) return <BootError message={error} onRetry={reload} />;

  return (
    <MediaProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<Home />} />
            <Route path="courses" element={<Courses />} />
            <Route path="courses/:id" element={<CourseDetail />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route
              path="dashboard"
              element={
                <RequireAuth>
                  <Dashboard />
                </RequireAuth>
              }
            />
            <Route
              path="account"
              element={
                <RequireAuth>
                  <Account />
                </RequireAuth>
              }
            />
            <Route
              path="learn/:courseId"
              element={
                <RequireAuth>
                  <Learn />
                </RequireAuth>
              }
            />
            <Route
              path="certificate/:courseId"
              element={
                <RequireAuth>
                  <Certificate />
                </RequireAuth>
              }
            />
            <Route
              path="educator"
              element={
                <RequireRole role="educator">
                  <EducatorDashboard />
                </RequireRole>
              }
            />
            <Route
              path="educator/courses/new"
              element={
                <RequireRole role="educator">
                  <CourseEditor />
                </RequireRole>
              }
            />
            <Route
              path="educator/courses/:id/edit"
              element={
                <RequireRole role="educator">
                  <CourseEditor />
                </RequireRole>
              }
            />
            <Route
              path="educator/courses/:id/analytics"
              element={
                <RequireRole role="educator">
                  <CourseAnalytics />
                </RequireRole>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </MediaProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <ConfigProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ConfigProvider>
    </ToastProvider>
  );
}
