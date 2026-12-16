import { Platform } from 'react-native';

const TOKEN_KEY = 'rewrite_fc_jwt_token';
let memoryToken: string | null = null;

interface SecureStoreLike {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
}

interface WebStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

function getWebStorage(): WebStorageLike | undefined {
  return (globalThis as { localStorage?: WebStorageLike }).localStorage;
}

async function getNativeSecureStore(): Promise<SecureStoreLike | null> {
  if (Platform.OS === 'web') return null;
  try {
    const mod = (await import('expo-secure-store' as string)) as SecureStoreLike;
    return mod;
  } catch {
    return null;
  }
}

export async function saveAuthToken(token: string, remember: boolean): Promise<void> {
  memoryToken = token;
  if (!remember) return;

  const secure = await getNativeSecureStore();
  if (secure) {
    await secure.setItemAsync(TOKEN_KEY, token);
    return;
  }
  getWebStorage()?.setItem(TOKEN_KEY, token);
}

export async function loadAuthToken(): Promise<string | null> {
  if (memoryToken) return memoryToken;

  const secure = await getNativeSecureStore();
  if (secure) {
    return secure.getItemAsync(TOKEN_KEY);
  }
  return getWebStorage()?.getItem(TOKEN_KEY) ?? null;
}

export async function clearAuthToken(): Promise<void> {
  memoryToken = null;
  const secure = await getNativeSecureStore();
  if (secure) {
    await secure.deleteItemAsync(TOKEN_KEY);
    return;
  }
  getWebStorage()?.removeItem(TOKEN_KEY);
}
