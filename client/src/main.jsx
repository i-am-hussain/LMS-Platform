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
    <div className="boot-screen">
      <h1>Sign-in is not configured.</h1>
      <p>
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
