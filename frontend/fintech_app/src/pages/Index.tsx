// Shell responsivo do app:
//
//  • Celular (< lg): TopBar no topo, conteúdo rolável, BottomNav na base com o
//    botão "+" central (alcance do polegar). A coluna tem a altura exata da tela
//    (100dvh), então só a área do meio rola e as barras nunca saem do lugar.
//  • Desktop (≥ lg): SideNav fixa à esquerda, conteúdo ocupa toda a largura
//    restante e cresce até max-w-6xl. Sem BottomNav.
//
// A navegação continua em state local — é o mesmo padrão do Linear, Notion
// e bancos digitais, onde a URL não muda a cada troca de aba.
import { lazy, Suspense, useCallback, useEffect, useState } from "react";

import { TopBar } from "@/components/finsight/TopBar";
import { BottomNav } from "@/components/finsight/BottomNav";
import { SideNav } from "@/components/finsight/SideNav";
import { abaAtiva, type Screen } from "@/components/finsight/navegacao";
import { OverviewScreen } from "@/components/finsight/screens/OverviewScreen";
import { NovoLancamentoModal, type DestinoLancamento } from "@/components/finsight/NovoLancamentoModal";
import { ContaSelecionadaProvider } from "@/context/ContaSelecionadaContext";
import { SkeletonCard } from "@/components/ui/skeleton";
import { definirTelaAtual } from "@/lib/logger";

// A Visão geral é a primeira tela e vem no mesmo arquivo; as demais só são
// baixadas quando o usuário abre cada uma.
const AnalyticsScreen = lazy(() => import("@/components/finsight/screens/AnalyticsScreen").then((m) => ({ default: m.AnalyticsScreen })));
const TransactionsScreen = lazy(() => import("@/components/finsight/screens/TransactionsScreen").then((m) => ({ default: m.TransactionsScreen })));
const AddTransactionScreen = lazy(() => import("@/components/finsight/screens/AddTransactionScreen").then((m) => ({ default: m.AddTransactionScreen })));
const ProfileScreen = lazy(() => import("@/components/finsight/screens/ProfileScreen").then((m) => ({ default: m.ProfileScreen })));
const EstornoTransacaoScreen = lazy(() => import("@/components/finsight/screens/EstornoTransacaoScreen").then((m) => ({ default: m.EstornoTransacaoScreen })));
const ExtratosScreen = lazy(() => import("@/components/finsight/screens/ExtratosScreen").then((m) => ({ default: m.ExtratosScreen })));

const CarregandoTela = () => (
  <div className="screen-scroll">
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <SkeletonCard />
      <SkeletonCard />
    </div>
  </div>
);

const Index = () => {
  const [screen, setScreen] = useState<Screen>("home");
  const [lancarAberto, setLancarAberto] = useState(false);
  // true só quando o Perfil foi aberto pela opção "Enviar pelo Telegram ou WhatsApp".
  const [focarIntegracoes, setFocarIntegracoes] = useState(false);

  useEffect(() => {
    definirTelaAtual(screen);
  }, [screen]);

  // Trocar de tela sempre volta ao topo da nova tela (a área rolável é recriada).
  const navegar = useCallback((destino: Screen) => {
    setFocarIntegracoes(false);
    setScreen(destino);
  }, []);

  // O "+" abre a folha com as três formas de lançar; cada opção leva a uma tela.
  const escolherLancamento = useCallback((destino: DestinoLancamento) => {
    if (destino === "registrar") navegar("add");
    else if (destino === "importar") navegar("extratos");
    else { setScreen("profile"); setFocarIntegracoes(true); }
  }, [navegar]);

  return (
    <ContaSelecionadaProvider>
      <div className="h-[100dvh] bg-background lg:flex">
        <h1 className="sr-only">FinSight — Finanças pessoais</h1>

        {/* Sidebar (somente desktop). Em telas menores ela não renderiza. */}
        <SideNav
          active={abaAtiva(screen, "side")}
          onChange={navegar}
          onAdd={() => setLancarAberto(true)}
        />

        {/* Coluna principal */}
        <div className="flex h-full min-w-0 flex-1 flex-col">
          <TopBar onNavigate={navegar} />

          <main className="flex min-h-0 flex-1 flex-col overflow-hidden" key={screen}>
           <Suspense fallback={<CarregandoTela />}>
            {screen === "home" && <OverviewScreen onNavigate={navegar} />}
            {screen === "analytics" && <AnalyticsScreen />}
            {screen === "payments" && (
              <TransactionsScreen
                onAbrirEstorno={() => navegar("estorno")}
                onNavigate={navegar}
              />
            )}
            {screen === "add" && <AddTransactionScreen />}
            {screen === "estorno" && <EstornoTransacaoScreen onCancelar={() => navegar("payments")} />}
            {screen === "extratos" && <ExtratosScreen />}
            {screen === "profile" && <ProfileScreen focarIntegracoes={focarIntegracoes} />}
           </Suspense>
          </main>

          {/* BottomNav só em telas menores que lg. */}
          <BottomNav
            active={abaAtiva(screen, "bottom")}
            adicionando={screen === "add"}
            onChange={navegar}
            onAdd={() => setLancarAberto(true)}
          />
        </div>
      </div>

      <NovoLancamentoModal open={lancarAberto} onOpenChange={setLancarAberto} onEscolher={escolherLancamento} />
    </ContaSelecionadaProvider>
  );
};

export default Index;
