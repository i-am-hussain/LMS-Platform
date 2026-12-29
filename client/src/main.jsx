import { ClerkProvider } from '@clerk/react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { ThemeProvider, useTheme } from './context/ThemeContext.jsx';
import { clerkAppearance } from './utils/clerkAppearance.js';
import './index.css';

const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

function ClerkRoot() {
  const { theme } = useTheme();
  return (
    <ClerkProvider
      publishableKey={publishableKey}
      afterSignOutUrl="/"
      appearance={clerkAppearance(theme)}
    >
      <App />
    </ClerkProvider>
  );
}

function MissingClerkKey() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper p-7 text-center">
      <h1 className="font-heading text-[clamp(1.5rem,3vw,2rem)] font-extrabold text-ink">Sign-in is not configured.</h1>
      <p className="max-w-[460px] text-[0.9rem] text-muted">
        Add VITE_CLERK_PUBLISHABLE_KEY to the client environment, then rebuild the app.
      </p>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  publishableKey ? (
    <ThemeProvider>
      <ClerkRoot />
    </ThemeProvider>
  ) : (
    <ThemeProvider>
      <MissingClerkKey />
    </ThemeProvider>
  ),
);
