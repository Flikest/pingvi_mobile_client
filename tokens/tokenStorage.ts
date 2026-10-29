import * as SecureStore from 'expo-secure-store';

export async function saveToken(key: string, value: string) {
  if (typeof value !== 'string' || value === '') {
    console.error(`saveToken: invalid value for key "${key}":`, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function getToken(key: string) {
  return await SecureStore.getItemAsync(key);
}

export async function deleteToken(key: string) {
  await SecureStore.deleteItemAsync(key);
}
