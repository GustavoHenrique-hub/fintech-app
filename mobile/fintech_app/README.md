# FinSight Mobile — React Native + Expo (Android & iOS)

Aplicativo nativo **Android** e **iOS** do **FinSight**, estruturado em **Clean Architecture**, **Expo Router**, **TypeScript (strict)** e **NativeWind (Tailwind CSS)**.

## Arquitetura

- `app/` — Rotas finas do Expo Router (`(auth)`, `(tabs)`, modais e telas de fluxo).
- `src/core/` — Configurações de ambiente, constantes, tratamento de erros (`AppError`), eventos de sessão, haptics, logger com redação de dados sensíveis e utilitários (`cn`, moeda BRL, datas, contraste WCAG de cores, `Idempotency-Key`).
- `src/domain/` — Entidades puras, portas de repositório (`RepositorySet`), regras de negócio testadas (saldo livre, metas, caixinhas, filtros, força de senha, validação de upload) e schemas Zod. Zero acoplamento a React Native/Expo.
- `src/data/` — Cliente HTTP Axios (`Authorization: Bearer`, `expo-secure-store`, normalização de erros), repositórios REST alinhados ao Spring Boot 4 e motor completo de **Modo Demonstração local**.
- `src/presentation/` — Biblioteca atômica de componentes (`components/ui/`), sistema de **tutoriais interativos em 3 camadas** (`components/tutorial/`), componentes de domínio (`components/domain/`), stores Zustand, providers e telas.

## Como rodar localmente

```powershell
cd mobile\fintech_app
npm install
npx expo start
```

- **Android (Emulador ou celular físico):** pressione `a` ou leia o QR Code no app **Expo Go**.
- **iOS (iPhone físico sem Mac):** leia o QR Code com o app **Expo Go**.
- **Testar imediatamente sem subir o backend:** toque em **"Explorar modo demonstração"** na tela de login (ou crie uma conta em modo demonstração local) para ver todos os recursos e o **tour guiado pós-cadastro**.
- **Conectar ao backend local Spring Boot:** copie `.env.example` para `.env` e defina `EXPO_PUBLIC_API_URL` (ou ajuste diretamente no botão **API** da tela de login).

## Como rodar via Docker (integrado à stack do projeto)

O serviço `mobile` já está configurado em `infra/docker-compose.yml` (`infra/mobile.Dockerfile`) na porta **8081**:

```powershell
# Subir toda a stack (postgres + backend + frontend + mobile + n8n)
.\subir.cmd

# Ou subir apenas o container do mobile
cd infra
docker compose up -d --build mobile
docker compose logs -f mobile   # exibe o QR Code para o Expo Go
```

- **Celular físico (Android ou iPhone no mesmo Wi-Fi):** em `infra/.env`, defina `MOBILE_HOST_IP=<IP_DA_SUA_MAQUINA>` (descubra com `ipconfig`) e, para apontar para o backend no Docker, `MOBILE_API_URL=http://<IP_DA_SUA_MAQUINA>:3000/api` (passando pelo proxy nginx).
- **Firewall bloqueando LAN:** defina `MOBILE_EXPO_HOST=tunnel` em `infra/.env`.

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
