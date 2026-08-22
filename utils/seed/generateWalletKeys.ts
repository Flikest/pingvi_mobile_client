import { ethers } from 'ethers';

export interface WalletKeys {
  mnemonic: string;
  privateKey: string;
  publicKey: string;
  address: string;
}

/**
 * Генерирует ключи кошелька из сид-фразы
 */
export const generateWalletKeys = (
  mnemonic: string,
  derivationPath: string = "m/44'/60'/0'/0/0"
): WalletKeys => {
  try {
    if (!mnemonic || mnemonic.trim().split(' ').length < 12) {
      throw new Error("Invalid mnemonic phrase");
    }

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
    console.error("Error generating wallet keys:", error);
    throw new Error("Failed to generate wallet keys from mnemonic");
  }
};
