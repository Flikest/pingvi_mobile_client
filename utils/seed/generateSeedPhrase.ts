// 1. Сначала импортируем полифил случайных чисел (строго до импорта ethers!)
import 'react-native-get-random-values';

// 2. Импортируем ethers
import { ethers } from 'ethers';

/**
 * Генерирует сид-фразу (мнемонику) из 12 слов
 */
export const generateSeedPhrase = (): string => {
  try {
    // В ethers v6 Wallet.createRandom() работает синхронно
    const randomWallet = ethers.Wallet.createRandom();
    
    // Получаем фразу из объекта Mnemonic
    const mnemonicPhrase = randomWallet.mnemonic?.phrase;
    
    if (!mnemonicPhrase) {
      throw new Error("Mnemonic object is empty or undefined");
    }
    
    console.log("Seed phrase generated successfully");
    return mnemonicPhrase;
  } catch (error) {
    console.error("Error generating seed phrase:", error);
    throw new Error("Failed to generate seed phrase");
  }
};
