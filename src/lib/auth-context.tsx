import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { User, UserRole } from "./types";
import { getSessionUser, loginUser, logoutUser } from "./api/auth.functions";
import { updateMyProfile } from "./api/backend.functions";

interface AuthContextValue {
  user: User | null;
  role: UserRole | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (profile: {
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getSessionUser()
      .then((sessionUser) => {
        if (!cancelled) setUser(sessionUser);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const loggedUser = await loginUser({ data: { email, password } });
    setUser(loggedUser);
  }, []);

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (profile: {
      name: string;
      email: string;
      phone: string;
      address: string;
      city: string;
    }) => {
      const updatedUser = await updateMyProfile({ data: profile });
      setUser(updatedUser);
    },
    [],
  );

  const value = useMemo(
    () => ({ user, role: user?.role ?? null, loading, login, logout, updateProfile }),
    [loading, login, logout, updateProfile, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
