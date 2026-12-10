import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authEvents } from "../../core/events/authEvents";
import { getRepositories } from "../../data/repositories/repositoryFactory";
import { secureTokenStorage } from "../../data/storage/secureTokenStorage";
import type { CadastroUsuarioInput, LoginCredentials, SessaoUsuario } from "../../domain/entities";
import { useAppModeStore } from "../stores/appModeStore";
import { useTutorialStore } from "../stores/tutorialStore";

interface AuthContextValue {
  isReady: boolean;
  isAuthenticated: boolean;
  session: SessaoUsuario | null;
  loginApi: (credentials: LoginCredentials) => Promise<void>;
  registerAndLogin: (
    input: CadastroUsuarioInput,
    options?: {
      useDemoFallback?: boolean;
      bancoInicial?: { bancoId: number; bancoCode: string; saldoInicial: number } | null;
    },
  ) => Promise<void>;
  enterDemoMode: (options?: { showTour?: boolean }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [session, setSession] = useState<SessaoUsuario | null>(null);
  const queryClient = useQueryClient();

  const hydrateMode = useAppModeStore((s) => s.hydrate);
  const setMode = useAppModeStore((s) => s.setMode);
  const hydrateTutorials = useTutorialStore((s) => s.hydrate);
  const schedulePostSignupTour = useTutorialStore((s) => s.schedulePostSignupTour);

  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.all([hydrateMode(), hydrateTutorials()]);
      const [token, savedSession] = await Promise.all([
        secureTokenStorage.getToken(),
        secureTokenStorage.getSession(),
      ]);

      if (!active) return;

      if (token && savedSession) {
        const exp = Date.parse(savedSession.expiraEm);
        if (!Number.isNaN(exp) && exp < Date.now() && !savedSession.isDemo) {
          await secureTokenStorage.clearAuth();
          setSession(null);
        } else {
          if (savedSession.isDemo) {
            await setMode("demo");
          } else {
            await setMode("api");
          }
          setSession(savedSession);
        }
      }
      setIsReady(true);
    })();

    return () => {
      active = false;
    };
  }, [hydrateMode, hydrateTutorials, setMode]);

  const logout = useCallback(async () => {
    const mode = useAppModeStore.getState().mode;
    try {
      if (mode === "api") {
        await getRepositories("api").auth.logout();
      }
    } catch {
      // Clear local credentials even if network logout fails
    } finally {
      await secureTokenStorage.clearAuth();
      queryClient.clear();
      setSession(null);
    }
  }, [queryClient]);

  useEffect(() => {
    return authEvents.on("auth:logout", () => {
      queryClient.clear();
      setSession(null);
    });
  }, [queryClient]);

  const loginApi = useCallback(
    async (credentials: LoginCredentials) => {
      await setMode("api");
      const repos = getRepositories("api");
      const res = await repos.auth.login(credentials);
      const nextSession: SessaoUsuario = {
        idUsuario: res.idUsuario,
        usuarioCode: res.usuarioCode,
        expiraEm: res.expiraEm,
        isDemo: false,
      };
      await secureTokenStorage.saveAuth(res.token, nextSession);
      queryClient.clear();
      setSession(nextSession);
    },
    [queryClient, setMode],
  );

  const registerAndLogin = useCallback(
    async (
      input: CadastroUsuarioInput,
      options?: {
        useDemoFallback?: boolean;
        bancoInicial?: { bancoId: number; bancoCode: string; saldoInicial: number } | null;
      },
    ) => {
      const targetMode = options?.useDemoFallback ? "demo" : "api";
      await setMode(targetMode);
      const repos = getRepositories(targetMode);

      await repos.usuario.cadastrar(input);
      const loginRes = await repos.auth.login({
        email: input.email,
        senha: input.senha,
      });

      const nextSession: SessaoUsuario = {
        idUsuario: loginRes.idUsuario,
        usuarioCode: loginRes.usuarioCode,
        expiraEm: loginRes.expiraEm,
        isDemo: targetMode === "demo",
      };

      await secureTokenStorage.saveAuth(loginRes.token, nextSession);

      if (options?.bancoInicial) {
        try {
          await repos.conta.criar({
            usuarioId: loginRes.idUsuario,
            usuarioCode: loginRes.usuarioCode,
            tipo: "corrente",
            bancoId: options.bancoInicial.bancoId,
            bancoCode: options.bancoInicial.bancoCode,
            saldoInicial: options.bancoInicial.saldoInicial,
            padrao: true,
          });
          await useTutorialStore.getState().completeFirstStep("bank");
        } catch {
          // Non-blocking: user can link a bank right after entering the app
        }
      }

      // Dispara os pequenos tutoriais interativos assim que o usuário cria a conta!
      await schedulePostSignupTour();
      queryClient.clear();
      setSession(nextSession);
    },
    [queryClient, schedulePostSignupTour, setMode],
  );

  const enterDemoMode = useCallback(
    async (options?: { showTour?: boolean }) => {
      await setMode("demo");
      const repos = getRepositories("demo");
      const res = await repos.auth.login({ email: "", senha: "" });
      const nextSession: SessaoUsuario = {
        idUsuario: res.idUsuario,
        usuarioCode: res.usuarioCode,
        expiraEm: res.expiraEm,
        isDemo: true,
      };
      await secureTokenStorage.saveAuth(res.token, nextSession);

      const tut = useTutorialStore.getState();
      if (options?.showTour || !tut.hasCompletedPostSignupTour) {
        await schedulePostSignupTour();
      }

      queryClient.clear();
      setSession(nextSession);
    },
    [queryClient, schedulePostSignupTour, setMode],
  );

  return (
    <AuthContext.Provider
      value={{
        isReady,
        isAuthenticated: Boolean(session),
        session,
        loginApi,
        registerAndLogin,
        enterDemoMode,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
