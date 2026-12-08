// Abstração segura de persistência local (web/WebView/Safari privado).
// Centraliza o acesso para facilitar a troca futura por Capacitor Preferences / Keychain.

export function getItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setItem(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeItem(key: string): boolean {
  try {
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export const storage = {
  getItem,
  setItem,
  removeItem,
};

export default storage;
