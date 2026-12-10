# ==============================================================================
#  Mobile — FinSight (React Native + Expo SDK 58 + NativeWind v4)
#
#  Sobe o Metro / Expo Dev Server na porta 8081 para testar no Android Emulator,
#  iOS Simulator ou celular físico (Android / iPhone) via Expo Go.
#
#  Usa node:22-bookworm-slim (glibc) para evitar problemas de binários nativos
#  do Tailwind/LightningCSS/Expo CLI em Alpine (musl).
#
#  Contexto de build: mobile/fintech_app
# ==============================================================================

FROM node:22-bookworm-slim

WORKDIR /app

# Instala já como "node": um chown -R depois do npm ci regravaria o node_modules
# inteiro numa camada nova (≈6 min de build e o dobro do tamanho da imagem).
RUN chown node:node /app && mkdir -p /home/node/.npm-global && chown node:node /home/node/.npm-global
USER node

# Instala dependências antes de copiar o código para aproveitar o cache do Docker.
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci

COPY --chown=node:node . .

RUN mkdir -p /app/.expo

ENV CI=false \
    EXPO_NO_TELEMETRY=1 \
    EXPO_DEVTOOLS_LISTEN_ADDRESS=0.0.0.0 \
    CHOKIDAR_USEPOLLING=true \
    WATCHPACK_POLLING=true \
    NPM_CONFIG_PREFIX=/home/node/.npm-global \
    PATH="/home/node/.npm-global/bin:${PATH}"

EXPOSE 8081

# Escuta em 0.0.0.0:8081.
# - MOBILE_HOST_IP (no infra/.env): IP da sua máquina na rede Wi-Fi para Expo Go.
# - MOBILE_EXPO_HOST: "lan" (padrão) ou "tunnel" (se o firewall bloquear a LAN).
# - MOBILE_EXPO_ARGS: flags extras opcionais (ex.: "--clear").
CMD ["sh", "-c", "npx expo start --port 8081 --host ${EXPO_HOST_MODE:-lan} ${EXPO_START_ARGS:-}"]
