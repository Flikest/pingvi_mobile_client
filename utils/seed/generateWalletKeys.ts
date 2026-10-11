import { base58 } from '@scure/base';
import { HDKey } from '@scure/bip32';
import { Keypair } from '@solana/web3.js';
import * as bip39 from 'bip39';
import * as bitcoin from 'bitcoinjs-lib';
import { ECPairFactory } from 'ecpair';
import { ethers } from 'ethers';
import ecc from '@bitcoinerlab/secp256k1';

// Инициализируем фабрику ECPair для корректной работы с Биткоин-ключами в TypeScript
const ECPair = ECPairFactory(ecc);

export interface WalletKeys {
  mnemonic: string;
  privateKey: string; // Строковое представление приватного ключа для локального хранения
  publicKey: string;  // Публичный ключ в формате hex или base58
  address: string;    // Итоговый адрес кошелька для отправки на бэкенд
}

/**
 * Внутренний хелпер для проверки валидности сид-фразы
 */
const validateMnemonicHelper = (mnemonic: string): void => {
  if (!mnemonic || mnemonic.trim().split(/\s+/).length < 12) {
    throw new Error("Invalid mnemonic phrase");
  }
};

/**
 * 1. Генерирует ключи кошелька EVM / BNB из сид-фразы
 */
export const generateWalletEvmBnbKeys = (
  mnemonic: string,
  derivationPath: string = "m/44'/60'/0'/0/0"
): WalletKeys => {
  try {
    validateMnemonicHelper(mnemonic);

    const hdNode = ethers.HDNodeWallet.fromPhrase(
      mnemonic,
      undefined,
      derivationPath
    );

    return {
      mnemonic: mnemonic,
      privateKey: hdNode.privateKey,
      publicKey: hdNode.publicKey,
      address: hdNode.address,
    };
  } catch (error) {
    console.error("Error generating EVM wallet keys:", error);
    throw new Error("Failed to generate EVM wallet keys from mnemonic");
  }
};

/**
 * 2. Генерирует ключи кошелька Solana из сид-фразы
 */
export const generateWalletSolKeys = (
  mnemonic: string,
  derivationPath: string = "m/44'/501'/0'/0'" // Стандартный путь BIP-44 для Solana
): WalletKeys => {
  try {
    validateMnemonicHelper(mnemonic);

    // Конвертируем сид-фразу в бинарный seed
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    
    // Создаем мастер-ключ и деривируем ключ для Solana
    const hdkey = HDKey.fromMasterSeed(seed);
    const child = hdkey.derive(derivationPath);

    if (!child.privateKey) {
      throw new Error("Failed to derive Solana private key");
    }

    // Восстанавливаем 64-байтную пару ключей Ed25519 из 32-байтного приватного семени
    const keypair = Keypair.fromSeed(child.privateKey);

    return {
      mnemonic: mnemonic,
      // Преобразуем secretKey кошелька (64 байта) в строку Base58 для хранения
      privateKey: base58.encode(keypair.secretKey),
      publicKey: keypair.publicKey.toBase58(),
      address: keypair.publicKey.toBase58(), // В Solana адрес совпадает с публичным ключом
    };
  } catch (error) {
    console.error("Error generating Solana wallet keys:", error);
    throw new Error("Failed to generate Solana wallet keys from mnemonic");
  }
};

/**
 * 3. Генерирует ключи кошелька Bitcoin (Native SegWit bc1q) из сид-фразы
 */
export const generateWalletBtcKeys = (
  mnemonic: string,
  derivationPath: string = "m/84'/0'/0'/0/0" // Стандарт BIP-84 для адресов Native SegWit (bc1q...)
): WalletKeys => {
  try {
    validateMnemonicHelper(mnemonic);

    const network = bitcoin.networks.bitcoin; // Для тестов замените на bitcoin.networks.testnet
    const seed = bip39.mnemonicToSeedSync(mnemonic);
    const hdkey = HDKey.fromMasterSeed(seed);
    const child = hdkey.derive(derivationPath);

    if (!child.privateKey || !child.publicKey) {
      throw new Error('Failed to derive Bitcoin keys');
    }

    // Используем инициализированную фабрику ECPair
    const keyPair = ECPair.fromPrivateKey(Buffer.from(child.privateKey), { network });
    const privateKeyWIF = keyPair.toWIF(); // Приватный ключ в универсальном формате WIF (строка)

    // Генерируем публичный нативный адрес формата bc1q...
    const { address } = bitcoin.payments.p2wpkh({
      pubkey: Buffer.from(child.publicKey),
      network,
    });

    if (!address) {
      throw new Error('Failed to generate Bitcoin address');
    }

    return {
      mnemonic: mnemonic,
      privateKey: privateKeyWIF, 
      publicKey: Buffer.from(child.publicKey).toString('hex'), 
      address: address, 
    };
  } catch (error) {
    console.error("Error generating Bitcoin wallet keys:", error);
    throw new Error("Failed to generate Bitcoin wallet keys from mnemonic");
  }
};

/**
 * Набор ключей всех поддерживаемых сетей, полученных из одной сид-фразы
 */
export interface AllWalletKeys {
  evm: WalletKeys;
  sol: WalletKeys;
  btc: WalletKeys;
}

/**
 * 4. Генерирует ключи всех поддерживаемых сетей (EVM, Solana, Bitcoin)
 * из одной сид-фразы
 */
export const generateAllWalletKeys = (mnemonic: string): AllWalletKeys => {
  try {
    return {
      evm: generateWalletEvmBnbKeys(mnemonic),
      sol: generateWalletSolKeys(mnemonic),
      btc: generateWalletBtcKeys(mnemonic),
    };
  } catch (error) {
    console.error("Error generating wallet keys for all networks:", error);
    throw new Error("Failed to generate wallet keys from mnemonic");
  }
};
