import { Platform } from "react-native";

const FALLBACK_ANDROID_DEV_URL = "http://10.0.2.2:8082";
const FALLBACK_IOS_DEV_URL = "http://localhost:8082";

export function normalizeBaseUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  if (!/^https?:\/\//i.test(trimmed)) return null;
  if (!__DEV__ && /^http:\/\//i.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function resolveApiBaseUrl(overrideUrl?: string | null): string {
  const fromOverride = normalizeBaseUrl(overrideUrl);
  if (fromOverride) return fromOverride;

  const fromEnv = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL);
  if (fromEnv) return fromEnv;

  if (Platform.OS === "android") {
    return FALLBACK_ANDROID_DEV_URL;
  }
  return FALLBACK_IOS_DEV_URL;
}
