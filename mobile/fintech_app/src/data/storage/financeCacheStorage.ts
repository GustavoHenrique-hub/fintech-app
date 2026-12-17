import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Transacao } from "../../domain/entities";

const CACHE_KEY_PREFIX = "@finsight/cache/transacoes/v1/";

export interface CachedTransacoesPayload {
  data: Transacao[];
  updatedAt: number;
}

const memoryCache = new Map<number, CachedTransacoesPayload>();

export function getMemoryTransacoesCache(usuarioId: number): CachedTransacoesPayload | null {
  return memoryCache.get(usuarioId) ?? null;
}

export async function saveTransacoesCache(
  usuarioId: number,
  data: Transacao[],
): Promise<CachedTransacoesPayload> {
  const payload: CachedTransacoesPayload = {
    data,
    updatedAt: Date.now(),
  };
  memoryCache.set(usuarioId, payload);
  try {
    await AsyncStorage.setItem(`${CACHE_KEY_PREFIX}${usuarioId}`, JSON.stringify(payload));
  } catch {
    // Falha de disco não deve impedir o fluxo principal — cache em memória já está ativo.
  }
  return payload;
}

export async function loadTransacoesCache(
  usuarioId: number,
): Promise<CachedTransacoesPayload | null> {
  const inMemory = memoryCache.get(usuarioId);
  if (inMemory) return inMemory;

  try {
    const raw = await AsyncStorage.getItem(`${CACHE_KEY_PREFIX}${usuarioId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedTransacoesPayload>;
    if (!Array.isArray(parsed.data) || typeof parsed.updatedAt !== "number") {
      return null;
    }
    const payload: CachedTransacoesPayload = {
      data: parsed.data,
      updatedAt: parsed.updatedAt,
    };
    memoryCache.set(usuarioId, payload);
    return payload;
  } catch {
    return null;
  }
}

export async function clearFinanceCache(): Promise<void> {
  const userIds = Array.from(memoryCache.keys());
  memoryCache.clear();
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter(
      (k) => k.startsWith(CACHE_KEY_PREFIX) || userIds.some((id) => k === `${CACHE_KEY_PREFIX}${id}`),
    );
    if (cacheKeys.length > 0) {
      await AsyncStorage.multiRemove(cacheKeys);
    }
  } catch {
    // Ignora erro de limpeza de disco
  }
}
