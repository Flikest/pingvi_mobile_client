import { createMMKV } from "react-native-mmkv";
import { AllWalletKeys, WalletKeys } from "./generateWalletKeys";

/**
 * Отдельный экземпляр MMKV под данные кошелька.
 *
 * Хранит мнемонику и данные всех сетей (EVM, Solana, Bitcoin):
 * приватный ключ, публичный ключ и адрес каждой сети.
 * Публичные данные (address/publicKey) читаются без обращения к Keychain
 * через getWalletPublicDataFromMmkv.
 */
export const walletMmkvStorage = createMMKV({ id: "wallet" });

/** Идентификаторы поддерживаемых сетей */
export const WALLET_NETWORKS = ["evm", "sol", "btc"] as const;
export type WalletNetworkId = (typeof WALLET_NETWORKS)[number];

/** Публичные данные одной сети (без приватной части) */
export interface NetworkPublicData {
  network: WalletNetworkId;
  address: string;
  publicKey: string;
}

const MNEMONIC_KEY = "wallet_mnemonic";

const privateKeyOf = (network: WalletNetworkId): string => `wallet_${network}_private_key`;
const publicKeyOf = (network: WalletNetworkId): string => `wallet_${network}_public_key`;
const addressOf = (network: WalletNetworkId): string => `wallet_${network}_address`;

/**
 * Сохраняет в MMKV данные всех сетей (EVM, Solana, Bitcoin) и мнемонику
 */
export const saveWalletToMmkv = (keys: AllWalletKeys): boolean => {
  try {
    walletMmkvStorage.set(MNEMONIC_KEY, keys.evm.mnemonic);

    const byNetwork: Record<WalletNetworkId, WalletKeys> = {
      evm: keys.evm,
      sol: keys.sol,
      btc: keys.btc,
    };

    for (const network of WALLET_NETWORKS) {
      const networkKeys = byNetwork[network];
      walletMmkvStorage.set(privateKeyOf(network), networkKeys.privateKey);
      walletMmkvStorage.set(publicKeyOf(network), networkKeys.publicKey);
      walletMmkvStorage.set(addressOf(network), networkKeys.address);
    }

    console.log("Wallet data saved to MMKV successfully");
    return true;
  } catch (error) {
    console.error("Error saving wallet to MMKV:", error);
    return false;
  }
};

/**
 * Читает из MMKV данные всех сетей.
 * Возвращает null, если кошелёк не сохранён или данные неполные.
 */
export const getWalletFromMmkv = (): AllWalletKeys | null => {
  try {
    const mnemonic = walletMmkvStorage.getString(MNEMONIC_KEY);
    if (!mnemonic) {
      return null;
    }

    const readNetwork = (network: WalletNetworkId): WalletKeys | null => {
      const privateKey = walletMmkvStorage.getString(privateKeyOf(network));
      const publicKey = walletMmkvStorage.getString(publicKeyOf(network));
      const address = walletMmkvStorage.getString(addressOf(network));

      if (!privateKey || !publicKey || !address) {
        return null;
      }

      return { mnemonic, privateKey, publicKey, address };
    };

    const evm = readNetwork("evm");
    const sol = readNetwork("sol");
    const btc = readNetwork("btc");

    if (!evm || !sol || !btc) {
      return null;
    }

    return { evm, sol, btc };
  } catch (error) {
    console.error("Error reading wallet from MMKV:", error);
    return null;
  }
};

/**
 * Читает из MMKV только публичные данные (address / publicKey) всех сетей
 */
export const getWalletPublicDataFromMmkv = (): NetworkPublicData[] => {
  try {
    const result: NetworkPublicData[] = [];

    for (const network of WALLET_NETWORKS) {
      const address = walletMmkvStorage.getString(addressOf(network));
      const publicKey = walletMmkvStorage.getString(publicKeyOf(network));

      if (address && publicKey) {
        result.push({ network, address, publicKey });
      }
    }

    return result;
  } catch (error) {
    console.error("Error reading wallet public data from MMKV:", error);
    return [];
  }
};

/**
 * Проверяет, существует ли кошелёк в MMKV
 */
export const hasWalletInMmkv = (): boolean => {
  return walletMmkvStorage.getString(MNEMONIC_KEY) !== undefined;
};

/**
 * Удаляет все данные кошелька из MMKV
 */
export const clearWalletFromMmkv = (): boolean => {
  try {
    walletMmkvStorage.remove(MNEMONIC_KEY);

    for (const network of WALLET_NETWORKS) {
      walletMmkvStorage.remove(privateKeyOf(network));
      walletMmkvStorage.remove(publicKeyOf(network));
      walletMmkvStorage.remove(addressOf(network));
    }

    console.log("Wallet data cleared from MMKV");
    return true;
  } catch (error) {
    console.error("Error clearing wallet from MMKV:", error);
    return false;
  }
};