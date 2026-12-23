import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth as useClerkAuth, useUser } from "@clerk/react";
import { api, setTokenGetter } from "../api/client.js";

const AuthContext = createContext(null);
const PENDING_ROLE_KEY = "forma_pending_role";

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
  const syncedClerkId = useRef(null);

  useEffect(() => {
    setTokenGetter(() => getToken());
    return () => setTokenGetter(null);
  }, [getToken]);

  useEffect(() => {
    if (!clerkLoaded) return undefined;
    let active = true;

    if (!isSignedIn) {
      syncedClerkId.current = null;
      setUser(null);
      setLoading(false);
      return undefined;
    }

    async function syncSession() {
      setLoading(true);
      try {
        let pendingRole = null;
        try {
          pendingRole = sessionStorage.getItem(PENDING_ROLE_KEY);
        } catch {
          // Storage can be blocked in private browsers.
        }
        const data = await api("/auth/sync", {
          method: "POST",
          body: pendingRole ? { role: pendingRole } : {},
        });
        try {
          sessionStorage.removeItem(PENDING_ROLE_KEY);
        } catch {
          // ignore
        }
        syncedClerkId.current = clerkUser?.id || null;
        if (active) setUser(data.user);
      } catch (error) {
        if (active) setUser(null);
        if (error.status === 401) await signOut().catch(() => {});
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
