# FinSight — Frontend

Aplicação web mobile-first de finanças pessoais (React + Vite + Tailwind, **TypeScript** em modo `strict`).

## Scripts

```powershell
npm install     # instala dependências
npm run dev     # sobe o dev server em http://localhost:3000 (proxy /api → :8082)
npm run build   # gera o build de produção em dist/
npm run preview # serve o build de produção localmente
npm run lint    # roda o ESLint (typescript-eslint)
npm test        # roda os testes (Vitest)
npx tsc -p tsconfig.app.json --noEmit   # checagem de tipos
```

## Estrutura

```
src/
├─ main.tsx              # bootstrap do React
├─ App.tsx               # providers globais + rotas (páginas carregadas sob demanda)
├─ index.css             # tokens (CSS vars) + estilos base do Tailwind
├─ types/
│  ├─ api.ts             # tipos dos DTOs do backend (espelho dos records Java)
│  └─ global.d.ts        # ErroApi, tipo de erro do React Query, env do Vite
├─ pages/
│  ├─ Index.tsx          # shell do app: SideNav (desktop) / TopBar + BottomNav (celular)
│  └─ auth/              # Login, Cadastro, Recuperar senha
├─ components/
│  ├─ auth/              # AuthLayout e campos compartilhados das telas de entrada
│  ├─ finsight/          # componentes do app (navegação, modais, BalanceChart)
│  │  └─ screens/        # Visão geral, Análises, Transações, Nova transação, Extratos, Estornos, Perfil
│  └─ ui/                # primitivas (botão, modal/bottom sheet, segmentado, inputs...)
├─ context/              # AuthContext, ContaSelecionadaContext
├─ hooks/                # React Query (contas, transações, resumo...) e use-toast
├─ services/             # chamadas HTTP tipadas, uma pasta por recurso
└─ lib/                  # formatação, período, cores (contraste), telefone...
```

## Paleta / Design system

A paleta vive em variáveis CSS HSL em [`src/index.css`](src/index.css) e é exposta ao
Tailwind como tokens semânticos (`primary`, `success`, `surface-purple`, etc.) via
[`tailwind.config.ts`](tailwind.config.ts). As cores de texto foram escolhidas por
contraste medido (WCAG AA); sobre a cor de um banco, `corTextoSobre()` em
[`src/lib/cor.ts`](src/lib/cor.ts) decide entre branco e tinta.

Regras de layout para celular: alvos de toque com 44px, texto mínimo de 12px, inputs
com 16px abaixo de 640px (evita o zoom do iOS), modais viram *bottom sheet* em telas
pequenas e animações respeitam `prefers-reduced-motion`.

Firebase (login com Google e notificações push): ver [`docs/FIREBASE.md`](../../docs/FIREBASE.md).
