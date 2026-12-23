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
const LAST_ACTIVE_KEY = "forma_last_active";
const SESSION_IDLE_MS = 24 * 60 * 60 * 1000;
const ACTIVITY_WRITE_MS = 30 * 1000;
const IDLE_CHECK_MS = 60 * 1000;
const CLERK_LOAD_TIMEOUT_MS = 12000;
const SYNC_ATTEMPTS = 4;
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "mousemove", "scroll", "touchstart"];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readLastActive() {
  try {
    const value = Number(window.localStorage.getItem(LAST_ACTIVE_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function writeLastActive(time = Date.now()) {
  try {
    window.localStorage.setItem(LAST_ACTIVE_KEY, String(time));
  } catch {
    // Storage can be blocked in private browsers.
  }
}

function clearLastActive() {
  try {
    window.localStorage.removeItem(LAST_ACTIVE_KEY);
  } catch {
    // ignore
  }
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
            // End the session if this device was idle for too long.
            const lastActive = readLastActive();
            if (lastActive && Date.now() - lastActive > SESSION_IDLE_MS) {
              clearLastActive();
              setUser(null);
              await signOut().catch(() => {});
              return;
            }
            writeLastActive();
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

  // Keep signed-in users on this device, and expire the session after idle time.
  useEffect(() => {
    if (!user) return undefined;
    let lastWrite = Date.now();
    writeLastActive(lastWrite);

    const touch = () => {
      const now = Date.now();
      if (now - lastWrite < ACTIVITY_WRITE_MS) return;
      lastWrite = now;
      writeLastActive(now);
    };

    const expire = async () => {
      clearLastActive();
      setUser(null);
      await signOut().catch(() => {});
    };

    const checkIdle = () => {
      const lastActive = readLastActive() ?? lastWrite;
      if (Date.now() - lastActive > SESSION_IDLE_MS) expire();
    };

    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, touch, { passive: true });
    }
    const timer = window.setInterval(checkIdle, IDLE_CHECK_MS);
    document.addEventListener("visibilitychange", checkIdle);
    window.addEventListener("focus", checkIdle);
    checkIdle();

    return () => {
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, touch);
      }
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", checkIdle);
      window.removeEventListener("focus", checkIdle);
    };
  }, [user?.id, signOut]);

  const logout = useCallback(async () => {
    clearLastActive();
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
