import { create } from "zustand";
import { PREF_STORAGE_KEYS } from "../../core/constants/storageKeys";
import { setApiBaseUrlOverride } from "../../data/http/httpClient";
import type { AppDataMode } from "../../data/repositories/repositoryFactory";
import { preferencesStorage } from "../../data/storage/preferencesStorage";

export type ThemePreference = "light" | "dark" | "system";

interface AppModeState {
  hydrated: boolean;
  mode: AppDataMode;
  apiUrlOverride: string | null;
  saldoOculto: boolean;
  themePreference: ThemePreference;
  hydrate: () => Promise<void>;
  setMode: (mode: AppDataMode) => Promise<void>;
  setApiUrlOverride: (url: string | null) => Promise<void>;
  toggleSaldoOculto: () => Promise<void>;
  setSaldoOculto: (value: boolean) => Promise<void>;
  setThemePreference: (pref: ThemePreference) => Promise<void>;
}

export const useAppModeStore = create<AppModeState>((set, get) => ({
  hydrated: false,
  mode: "demo",
  apiUrlOverride: null,
  saldoOculto: false,
  themePreference: "light",

  async hydrate() {
    if (get().hydrated) return;
    const [savedMode, savedUrl, savedHidden, savedTheme] = await Promise.all([
      preferencesStorage.getString(PREF_STORAGE_KEYS.APP_MODE),
      preferencesStorage.getString(PREF_STORAGE_KEYS.API_URL_OVERRIDE),
      preferencesStorage.getString(PREF_STORAGE_KEYS.SALDO_OCULTO),
      preferencesStorage.getString(PREF_STORAGE_KEYS.THEME_PREFERENCE),
    ]);

    const mode: AppDataMode = savedMode === "api" ? "api" : "demo";
    const apiUrlOverride = savedUrl && savedUrl.trim() ? savedUrl.trim() : null;
    const saldoOculto = savedHidden === "true";
    const themePreference: ThemePreference =
      savedTheme === "dark" || savedTheme === "system" ? savedTheme : "light";

    setApiBaseUrlOverride(apiUrlOverride);
    set({ hydrated: true, mode, apiUrlOverride, saldoOculto, themePreference });
  },

  async setMode(mode) {
    set({ mode });
    await preferencesStorage.setString(PREF_STORAGE_KEYS.APP_MODE, mode);
  },

  async setApiUrlOverride(url) {
    const normalized = url?.trim() ? url.trim() : null;
    setApiBaseUrlOverride(normalized);
    set({ apiUrlOverride: normalized });
    if (normalized) {
      await preferencesStorage.setString(PREF_STORAGE_KEYS.API_URL_OVERRIDE, normalized);
    } else {
      await preferencesStorage.remove(PREF_STORAGE_KEYS.API_URL_OVERRIDE);
    }
  },

  async toggleSaldoOculto() {
    const next = !get().saldoOculto;
    set({ saldoOculto: next });
    await preferencesStorage.setString(PREF_STORAGE_KEYS.SALDO_OCULTO, String(next));
  },

  async setSaldoOculto(value) {
    set({ saldoOculto: value });
    await preferencesStorage.setString(PREF_STORAGE_KEYS.SALDO_OCULTO, String(value));
  },

  async setThemePreference(pref) {
    set({ themePreference: pref });
    await preferencesStorage.setString(PREF_STORAGE_KEYS.THEME_PREFERENCE, pref);
  },
}));
