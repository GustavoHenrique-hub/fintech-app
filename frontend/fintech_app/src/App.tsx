import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";

import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { definirTelaAtual, instalarRastreadorDeCliques } from "@/lib/logger";

import NotFound from "./pages/NotFound";

// Cada página vira um arquivo JS separado: quem abre o login no celular não
// baixa o ApexCharts nem as telas do app (o bundle único tinha 1,3 MB).
const Index              = lazy(() => import("./pages/Index"));
const ComponentsShowcase = lazy(() => import("./pages/ComponentsShowcase"));
const LoginPage          = lazy(() => import("./pages/auth/LoginPage"));
const CadastroPage       = lazy(() => import("./pages/auth/CadastroPage"));
const EsquecerSenhaPage  = lazy(() => import("./pages/auth/EsquecerSenhaPage"));
const PrivacidadePage    = lazy(() => import("./pages/legal/PrivacidadePage"));
const TermosPage         = lazy(() => import("./pages/legal/TermosPage"));

const Carregando = () => (
  <div className="flex min-h-[100dvh] items-center justify-center bg-background" role="status" aria-label="Carregando">
    <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-primary border-t-transparent" />
  </div>
);

const RastreadorObservabilidade = () => {
  const { pathname } = useLocation();

  useEffect(() => instalarRastreadorDeCliques(), []);

  useEffect(() => {
    if (pathname !== "/") {
      definirTelaAtual(pathname);
    }
  }, [pathname]);

  return null;
};

const App = () => (
  <TooltipProvider>
    <Toaster />
    <Sonner />

    <BrowserRouter>
      <RastreadorObservabilidade />
      <AuthProvider>
        <Suspense fallback={<Carregando />}>
        <Routes>
          {/* Rotas públicas */}
          <Route path="/login"         element={<LoginPage />} />
          <Route path="/cadastro"      element={<CadastroPage />} />
          <Route path="/esqueci-senha" element={<EsquecerSenhaPage />} />
          <Route path="/privacidade"   element={<PrivacidadePage />} />
          <Route path="/termos"        element={<TermosPage />} />

          {/* Rotas protegidas */}
          <Route path="/" element={
            <ProtectedRoute><Index /></ProtectedRoute>
          } />
          <Route path="/components" element={
            <ProtectedRoute><ComponentsShowcase /></ProtectedRoute>
          } />

          {/* Catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  </TooltipProvider>
);

export default App;
