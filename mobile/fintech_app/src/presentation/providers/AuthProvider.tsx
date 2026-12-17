import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authEvents } from "../../core/events/authEvents";
import { getRepositories } from "../../data/repositories/repositoryFactory";
import { clearFinanceCache } from "../../data/storage/financeCacheStorage";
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
      bancoInicial?: { nome: string; bancoId: number; bancoCode: string; saldoInicial: number } | null;
    },
  ) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [session, setSession] = useState<SessaoUsuario | null>(null);
  const queryClient = useQueryClient();

  const hydrateMode = useAppModeStore((s) => s.hydrate);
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

      const legacyDemo =
        token === "demo-session-token" ||
        Boolean((savedSession as (SessaoUsuario & { isDemo?: boolean }) | null)?.isDemo);

      if (legacyDemo) {
        await secureTokenStorage.clearAuth();
        setSession(null);
      } else if (token && savedSession) {
        const exp = Date.parse(savedSession.expiraEm);
        if (!Number.isNaN(exp) && exp < Date.now()) {
          await secureTokenStorage.clearAuth();
          setSession(null);
        } else {
          setSession(savedSession);
        }
      }
      setIsReady(true);
    })();

    return () => {
      active = false;
    };
  }, [hydrateMode, hydrateTutorials]);

  const logout = useCallback(async () => {
    try {
      await getRepositories().auth.logout();
    } catch {
      // Clear local credentials even if network logout fails
    } finally {
      await secureTokenStorage.clearAuth();
      await clearFinanceCache();
      queryClient.clear();
      setSession(null);
    }
  }, [queryClient]);

  useEffect(() => {
    return authEvents.on("auth:logout", () => {
      void clearFinanceCache();
      queryClient.clear();
      setSession(null);
    });
  }, [queryClient]);

  const loginApi = useCallback(
    async (credentials: LoginCredentials) => {
      const repos = getRepositories();
      const res = await repos.auth.login(credentials);
      const nextSession: SessaoUsuario = {
        idUsuario: res.idUsuario,
        usuarioCode: res.usuarioCode,
        expiraEm: res.expiraEm,
      };
      await secureTokenStorage.saveAuth(res.token, nextSession);
      queryClient.clear();
      setSession(nextSession);
    },
    [queryClient],
  );

  const registerAndLogin = useCallback(
    async (
      input: CadastroUsuarioInput,
      options?: {
        bancoInicial?: { nome: string; bancoId: number; bancoCode: string; saldoInicial: number } | null;
      },
    ) => {
      const repos = getRepositories();

      await repos.usuario.cadastrar(input);
      const loginRes = await repos.auth.login({
        email: input.email,
        senha: input.senha,
      });

      const nextSession: SessaoUsuario = {
        idUsuario: loginRes.idUsuario,
        usuarioCode: loginRes.usuarioCode,
        expiraEm: loginRes.expiraEm,
      };

      await secureTokenStorage.saveAuth(loginRes.token, nextSession);

      if (options?.bancoInicial) {
        try {
          let bancoId = options.bancoInicial.bancoId;
          let bancoCode = options.bancoInicial.bancoCode;
          const bancosApi = await repos.conta.listarBancos();
          const alvo = options.bancoInicial.nome.toLowerCase();
          const match = bancosApi.find(
            (b) =>
              b.nome.toLowerCase() === alvo ||
              b.nome.toLowerCase().includes(alvo) ||
              b.code === bancoCode,
          );
          if (match) {
            bancoId = match.id;
            bancoCode = match.code;
          }

          await repos.conta.criar({
            usuarioId: loginRes.idUsuario,
            usuarioCode: loginRes.usuarioCode,
            tipo: "corrente",
            bancoId,
            bancoCode,
            saldoInicial: options.bancoInicial.saldoInicial,
            padrao: true,
          });
          await useTutorialStore.getState().completeFirstStep("bank");
        } catch {
          // Non-blocking: user can link a bank right after entering the app
        }
      }

      await schedulePostSignupTour();
      queryClient.clear();
      setSession(nextSession);
    },
    [queryClient, schedulePostSignupTour],
  );

  return (
    <AuthContext.Provider
      value={{
        isReady,
        isAuthenticated: Boolean(session),
        session,
        loginApi,
        registerAndLogin,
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
