import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { SECURE_STORAGE_KEYS } from "../../core/constants/storageKeys";
import type { SessaoUsuario } from "../../domain/entities";

// Fallback em memória apenas para web/ambientes sem Keychain/Keystore nativo.
const webMemoryFallback = new Map<string, string>();

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    webMemoryFallback.set(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value, SECURE_OPTIONS);
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return webMemoryFallback.get(key) ?? null;
  }
  return SecureStore.getItemAsync(key, SECURE_OPTIONS);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === "web") {
    webMemoryFallback.delete(key);
    return;
  }
  await SecureStore.deleteItemAsync(key, SECURE_OPTIONS);
}

export const secureTokenStorage = {
  async saveAuth(token: string, session: SessaoUsuario): Promise<void> {
    await Promise.all([
      setItem(SECURE_STORAGE_KEYS.AUTH_TOKEN, token),
      setItem(SECURE_STORAGE_KEYS.AUTH_SESSION, JSON.stringify(session)),
    ]);
  },

  async getToken(): Promise<string | null> {
    try {
      return await getItem(SECURE_STORAGE_KEYS.AUTH_TOKEN);
    } catch {
      return null;
    }
  },

  async getSession(): Promise<SessaoUsuario | null> {
    try {
      const raw = await getItem(SECURE_STORAGE_KEYS.AUTH_SESSION);
      if (!raw) return null;
      return JSON.parse(raw) as SessaoUsuario;
    } catch {
      return null;
    }
  },

  async clearAuth(): Promise<void> {
    await Promise.all([
      deleteItem(SECURE_STORAGE_KEYS.AUTH_TOKEN).catch(() => {}),
      deleteItem(SECURE_STORAGE_KEYS.AUTH_SESSION).catch(() => {}),
    ]);
  },
};
