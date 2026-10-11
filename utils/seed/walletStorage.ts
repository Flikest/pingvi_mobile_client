import * as Keychain from 'react-native-keychain';

// Для каждого элемента — свой сервис,
// т.к. Keychain хранит только одну запись (username/password) на service.
const SERVICE_BASE = 'com.yourwallet.app';

const SERVICES = {
  PRIVATE_KEY: `${SERVICE_BASE}.private_key`,
  MNEMONIC: `${SERVICE_BASE}.mnemonic`,
  ADDRESS: `${SERVICE_BASE}.address`,
  PUBLIC_KEY: `${SERVICE_BASE}.public_key`,
} as const;

const KEYS = {
  PRIVATE_KEY: 'wallet_private_key',
  MNEMONIC: 'wallet_mnemonic',
  ADDRESS: 'wallet_address',
  PUBLIC_KEY: 'wallet_public_key',
} as const;

// Универсальные операции записи/чтения по сервису
const setItem = async (service: string, username: string, value: string): Promise<void> => {
  await Keychain.setGenericPassword(username, value, { service });
};

const getItem = async (service: string, username: string): Promise<string | null> => {
  try {
    const credentials = await Keychain.getGenericPassword({ service });
    if (credentials && credentials.username === username) {
      return credentials.password;
    }
    return null;
  } catch (error) {
    console.error(`Error reading from Keychain (${service}):`, error);
    return null;
  }
};

/**
 * Сохраняет данные кошелька в Keychain:
 * сид-фразу (мнемонику), приватный, публичный ключи и адрес
 */
export const saveWalletToKeychain = async (
  privateKey: string,
  mnemonic: string,
  address: string,
  publicKey?: string
): Promise<boolean> => {
  try {
    await setItem(SERVICES.PRIVATE_KEY, KEYS.PRIVATE_KEY, privateKey);
    await setItem(SERVICES.MNEMONIC, KEYS.MNEMONIC, mnemonic);
    await setItem(SERVICES.ADDRESS, KEYS.ADDRESS, address);
    if (publicKey) {
      await setItem(SERVICES.PUBLIC_KEY, KEYS.PUBLIC_KEY, publicKey);
    }

    console.log('Wallet data saved to Keychain successfully');
    return true;
  } catch (error) {
    console.error('Error saving wallet to Keychain:', error);
    return false;
  }
};

/**
 * Получает приватный ключ из Keychain
 */
export const getPrivateKeyFromKeychain = async (): Promise<string | null> => {
  return getItem(SERVICES.PRIVATE_KEY, KEYS.PRIVATE_KEY);
};

/**
 * Получает мнемонику (сид-фразу) из Keychain
 */
export const getMnemonicFromKeychain = async (): Promise<string | null> => {
  return getItem(SERVICES.MNEMONIC, KEYS.MNEMONIC);
};

/**
 * Получает адрес из Keychain
 */
export const getAddressFromKeychain = async (): Promise<string | null> => {
  return getItem(SERVICES.ADDRESS, KEYS.ADDRESS);
};

/**
 * Получает публичный ключ из Keychain
 */
export const getPublicKeyFromKeychain = async (): Promise<string | null> => {
  return getItem(SERVICES.PUBLIC_KEY, KEYS.PUBLIC_KEY);
};

/**
 * Проверяет, существует ли кошелек в Keychain
 */
export const hasWalletInKeychain = async (): Promise<boolean> => {
  try {
    const credentials = await Keychain.getGenericPassword({
      service: SERVICES.PRIVATE_KEY,
    });

    return credentials !== false && credentials.username === KEYS.PRIVATE_KEY;
  } catch (error) {
    console.error('Error checking wallet in Keychain:', error);
    return false;
  }
};

/**
 * Удаляет все данные кошелька из Keychain
 */
export const clearWalletFromKeychain = async (): Promise<boolean> => {
  try {
    for (const service of Object.values(SERVICES)) {
      await Keychain.resetGenericPassword({ service });
    }
    console.log('Wallet data cleared from Keychain');
    return true;
  } catch (error) {
    console.error('Error clearing wallet from Keychain:', error);
    return false;
  }
};
