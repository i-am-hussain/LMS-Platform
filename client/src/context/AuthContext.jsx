import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth as useClerkAuth, useUser } from "@clerk/react";
import { api, setTokenGetter } from "../api/client.js";

const AuthContext = createContext(null);
const PENDING_ROLE_KEY = "forma_pending_role";
const CLERK_LOAD_TIMEOUT_MS = 12000;
const SYNC_ATTEMPTS = 4;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function AuthProvider({ children }) {
  const {
    isLoaded: clerkLoaded,
    isSignedIn,
    getToken,
    signOut,
  } = useClerkAuth();
  const { user: clerkUser } = useUser();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setTokenGetter(() => getToken());
    return () => setTokenGetter(null);
  }, [getToken]);

  // Do not leave the app on the boot screen if Clerk fails to load.
  useEffect(() => {
    if (clerkLoaded) return undefined;
    const timer = setTimeout(() => setLoading(false), CLERK_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [clerkLoaded]);

  useEffect(() => {
    if (!clerkLoaded) return undefined;
    let active = true;

    if (!isSignedIn) {
      setUser(null);
      setLoading(false);
      return undefined;
    }

    async function syncSession() {
      setLoading(true);
      let pendingRole = null;
      try {
        pendingRole = sessionStorage.getItem(PENDING_ROLE_KEY);
      } catch {
        // Storage can be blocked in private browsers.
      }

      try {
        for (let attempt = 0; attempt < SYNC_ATTEMPTS; attempt += 1) {
          try {
            const data = await api("/auth/sync", {
              method: "POST",
              body: pendingRole ? { role: pendingRole } : {},
            });
            if (!active) return;
            try {
              sessionStorage.removeItem(PENDING_ROLE_KEY);
            } catch {
              // ignore
            }
            setUser(data.user);
            return;
          } catch (error) {
            if (!active) return;
            if (error.status === 401) {
              setUser(null);
              await signOut().catch(() => {});
              return;
            }
            const retryable =
              !error.status ||
              error.status >= 500 ||
              error.status === 408 ||
              error.status === 429;
            if (!retryable || attempt === SYNC_ATTEMPTS - 1) {
              setUser(null);
              return;
            }
            // The API may still be starting when the page loads. Try again.
            await sleep(1000 * (attempt + 1));
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    syncSession();
    return () => {
      active = false;
    };
  }, [clerkLoaded, isSignedIn, clerkUser?.id, signOut]);

  const logout = useCallback(async () => {
    await signOut();
    setUser(null);
  }, [signOut]);

  const updateProfile = useCallback(async (payload) => {
    const data = await api("/auth/me", { method: "PATCH", body: payload });
    setUser(data.user);
    return data.user;
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api("/auth/me");
      setUser(data.user);
      return data.user;
    } catch (error) {
      if (error.status === 401) setUser(null);
      return null;
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, logout, refreshUser, updateProfile }),
    [user, loading, logout, refreshUser, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
