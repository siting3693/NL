"use client";

import { useCallback, useEffect, useState } from "react";

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  platformAdmin: boolean;
}

export interface AuthState {
  loading: boolean;
  authenticated: boolean;
  user: AuthUser | null;
  refresh: () => Promise<void>;
  logout: () => Promise<boolean>;
}

export function useAuth(): AuthState {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/auth/session", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!response.ok) {
        setAuthenticated(false);
        setUser(null);
        return;
      }
      const data = (await response.json()) as {
        authenticated: boolean;
        user?: AuthUser;
      };
      setAuthenticated(data.authenticated);
      setUser(data.user ?? null);
    } catch {
      setAuthenticated(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void refresh();
    });
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      const csrfResponse = await fetch("/api/auth/csrf", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!csrfResponse.ok) return false;
      const csrf = (await csrfResponse.json()) as { token: string };
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "x-csrf-token": csrf.token },
      });
      if (!response.ok) return false;
      setAuthenticated(false);
      setUser(null);
      return true;
    } catch {
      return false;
    }
  }, []);

  return { loading, authenticated, user, refresh, logout };
}
