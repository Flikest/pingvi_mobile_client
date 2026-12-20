import * as SecureStore from 'expo-secure-store';

type TokenListener = (key: string, value: string | null) => void;
const tokenListeners = new Set<TokenListener>();

export function subscribeTokenChange(listener: TokenListener) {
  tokenListeners.add(listener);
  return () => {
    tokenListeners.delete(listener);
  };
}

export async function saveToken(key: string, value: string) {
  if (typeof value !== 'string' || value === '') {
    console.error(`saveToken: invalid value for key "${key}":`, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
  tokenListeners.forEach((listener) => listener(key, value));
}

export async function getToken(key: string) {
  return await SecureStore.getItemAsync(key);
}

export async function deleteToken(key: string) {
  await SecureStore.deleteItemAsync(key);
  tokenListeners.forEach((listener) => listener(key, null));
}
