# FinSight Mobile — React Native + Expo (Android & iOS)

Aplicativo nativo **Android** e **iOS** do **FinSight**, estruturado em **Clean Architecture**, **Expo Router**, **TypeScript (strict)** e **NativeWind (Tailwind CSS)**.

## Arquitetura

- `app/` — Rotas finas do Expo Router (`(auth)`, `(tabs)`, modais e telas de fluxo).
- `src/core/` — Configurações de ambiente, constantes, tratamento de erros (`AppError`), eventos de sessão, haptics, logger com redação de dados sensíveis e utilitários (`cn`, moeda BRL, datas, contraste WCAG de cores, `Idempotency-Key`).
- `src/domain/` — Entidades puras, portas de repositório (`RepositorySet`), regras de negócio testadas (saldo livre, metas, caixinhas, filtros, força de senha, validação de upload) e schemas Zod. Zero acoplamento a React Native/Expo.
- `src/data/` — Cliente HTTP Axios (`Authorization: Bearer`, `expo-secure-store`, normalização de erros) e repositórios REST alinhados ao Spring Boot 4.
- `src/presentation/` — Biblioteca atômica de componentes (`components/ui/`), sistema de **tutoriais interativos em 3 camadas** (`components/tutorial/`), componentes de domínio (`components/domain/`), stores Zustand, providers e telas.

## Como rodar localmente (Expo Go no celular)

O servidor do Expo/Metro roda **direto na máquina local** via Node.js (fora do Docker):

```powershell
cd mobile\fintech_app
npm install
npx expo start
```

- **Celular físico (Android ou iPhone):** instale o app **Expo Go** e escaneie o QR Code exibido no terminal.
- **Se o QR Code sair com IP virtual (`172.x.x.x` do WSL/Hyper-V):** defina o IP real da sua rede (`ipconfig`) antes de subir:
  ```powershell
  $env:REACT_NATIVE_PACKAGER_HOSTNAME="192.168.x.x"
  npx expo start
  ```
- **Se o celular não conectar pela rede local (Wi-Fi isolado ou firewall):** use o modo tunnel:
  ```powershell
  npx expo start --tunnel
  ```
- **Emulador Android:** pressione `a` no terminal do Expo.
- **Conectar ao backend:**
  - Com a stack Docker (`.\subir.cmd`): defina `EXPO_PUBLIC_API_URL=http://<IP_DA_SUA_MAQUINA>:3000/api` em `.env` (proxy nginx).
  - Com o backend rodando local fora do Docker (`./mvnw spring-boot:run`): defina `EXPO_PUBLIC_API_URL=http://<IP_DA_SUA_MAQUINA>:8082` em `.env`.

## Build nativo (Android APK/AAB e iOS IPA na nuvem via EAS)

```powershell
npx eas build --platform android --profile preview
npx eas build --platform ios --profile preview
```

## Validação de qualidade

```powershell
npm run typecheck
npm test
```
