import { create } from "zustand";
import { PREF_STORAGE_KEYS } from "../../core/constants/storageKeys";
import { preferencesStorage } from "../../data/storage/preferencesStorage";

export type ThemePreference = "light" | "dark" | "system";

interface AppModeState {
  hydrated: boolean;
  saldoOculto: boolean;
  themePreference: ThemePreference;
  hydrate: () => Promise<void>;
  toggleSaldoOculto: () => Promise<void>;
  setSaldoOculto: (value: boolean) => Promise<void>;
  setThemePreference: (pref: ThemePreference) => Promise<void>;
}

export const useAppModeStore = create<AppModeState>((set, get) => ({
  hydrated: false,
  saldoOculto: false,
  themePreference: "light",

  async hydrate() {
    if (get().hydrated) return;
    const [savedHidden, savedTheme] = await Promise.all([
      preferencesStorage.getString(PREF_STORAGE_KEYS.SALDO_OCULTO),
      preferencesStorage.getString(PREF_STORAGE_KEYS.THEME_PREFERENCE),
    ]);

    const saldoOculto = savedHidden === "true";
    const themePreference: ThemePreference =
      savedTheme === "dark" || savedTheme === "system" ? savedTheme : "light";

    set({ hydrated: true, saldoOculto, themePreference });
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
