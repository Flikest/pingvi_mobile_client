import * as Keychain from 'react-native-keychain';

const SERVICE_KEY = 'com.yourwallet.app';

// Используем разные ключи для разных данных
const KEYS = {
  PRIVATE_KEY: 'wallet_private_key',
  MNEMONIC: 'wallet_mnemonic',
  ADDRESS: 'wallet_address',
} as const;

/**
 * Сохраняет данные кошелька в Keychain
 */
export const saveWalletToKeychain = async (
  privateKey: string,
  mnemonic: string,
  address: string
): Promise<boolean> => {
  try {
    // Сохраняем приватный ключ
    await Keychain.setGenericPassword(KEYS.PRIVATE_KEY, privateKey, {
      service: SERVICE_KEY,
    });
    
    // Сохраняем мнемонику
    await Keychain.setGenericPassword(KEYS.MNEMONIC, mnemonic, {
      service: SERVICE_KEY,
    });
    
    // Сохраняем адрес
    await Keychain.setGenericPassword(KEYS.ADDRESS, address, {
      service: SERVICE_KEY,
    });
    
    console.log('Wallet data saved to Keychain successfully');
    return true;
  } catch (error) {
    console.error('Error saving wallet to Keychain:', error);
    return false;
  }
};


export const getPrivateKeyFromKeychain = async (): Promise<string | null> => {
  try {
    const credentials = await Keychain.getGenericPassword({
      service: SERVICE_KEY,
    });
    
    // Проверяем, что это наш приватный ключ
    if (credentials && credentials.username === KEYS.PRIVATE_KEY) {
      return credentials.password;
    }
    return null;
  } catch (error) {
    console.error('Error getting private key from Keychain:', error);
    return null;
  }
};

/**
 * Получает мнемонику из Keychain
 */
export const getMnemonicFromKeychain = async (): Promise<string | null> => {
  try {
    const credentials = await Keychain.getGenericPassword({
      service: SERVICE_KEY,
    });
    
    if (credentials && credentials.username === KEYS.MNEMONIC) {
      return credentials.password;
    }
    return null;
  } catch (error) {
    console.error('Error getting mnemonic from Keychain:', error);
    return null;
  }
};

/**
 * Получает адрес из Keychain
 */
export const getAddressFromKeychain = async (): Promise<string | null> => {
  try {
    const credentials = await Keychain.getGenericPassword({
      service: SERVICE_KEY,
    });
    
    if (credentials && credentials.username === KEYS.ADDRESS) {
      return credentials.password;
    }
    return null;
  } catch (error) {
    console.error('Error getting address from Keychain:', error);
    return null;
  }
};

/**
 * Проверяет, существует ли кошелек в Keychain
 */
export const hasWalletInKeychain = async (): Promise<boolean> => {
  try {
    const credentials = await Keychain.getGenericPassword({
      service: SERVICE_KEY,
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
    await Keychain.resetGenericPassword({
      service: SERVICE_KEY,
    });
    console.log('Wallet data cleared from Keychain');
    return true;
  } catch (error) {
    console.error('Error clearing wallet from Keychain:', error);
    return false;
  }
};
