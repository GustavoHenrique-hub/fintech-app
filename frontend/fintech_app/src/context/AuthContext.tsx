import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import * as AuthService from "@/services/auth/AuthService";
import { TOKEN_KEY, USER_KEY } from "@/lib/constants";
import type { LoginResponse, SessaoUsuario } from "@/types/api";

function readUser(): SessaoUsuario | null {
  try { return JSON.parse(localStorage.getItem(USER_KEY) ?? "null"); } catch { return null; }
}

export interface AuthContextValue {
  token: string | null;
  user: SessaoUsuario | null;
  isAuthenticated: boolean;
  saveSession: (data: LoginResponse) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user,  setUser]  = useState<SessaoUsuario | null>(readUser);
  const navigate = useNavigate();

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const saveSession = useCallback((data: LoginResponse) => {
    const u: SessaoUsuario = {
      idUsuario:    data.idUsuario,
      usuarioCode:  data.usuarioCode,
      expiraEm:     data.expiraEm,
    };
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setToken(data.token);
    setUser(u);
  }, []);

  // interceptor 401 dispara esse evento → limpa sessão e redireciona
  useEffect(() => {
    const handler = () => {
      clearSession();
      navigate("/login", { replace: true });
    };
    window.addEventListener("auth:logout", handler);
    return () => window.removeEventListener("auth:logout", handler);
  }, [clearSession, navigate]);

  const logout = useCallback(async () => {
    if (token) {
      try { await AuthService.logout(token); } catch { /* ignora erros de rede */ }
    }
    clearSession();
    navigate("/login", { replace: true });
  }, [token, clearSession, navigate]);

  return (
    <AuthContext.Provider
      value={{ token, user, isAuthenticated: !!token, saveSession, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de AuthProvider");
  return ctx;
}
