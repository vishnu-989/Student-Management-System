import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getMe, login as apiLogin, logout as apiLogout, getGetMeQueryKey } from "@workspace/api-client-react";

export type UserRole = "admin" | "teacher" | "student";

export interface AuthUser {
  id: number;
  username: string;
  name: string;
  role: UserRole;
  studentId: number | null;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    getMe()
      .then((u) => setUser(u as AuthUser))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (username: string, password: string): Promise<AuthUser> => {
    const u = await apiLogin({ username, password });
    setUser(u as AuthUser);
    queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
    return u as AuthUser;
  };

  const logout = async () => {
    await apiLogout();
    setUser(null);
    queryClient.clear();
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
