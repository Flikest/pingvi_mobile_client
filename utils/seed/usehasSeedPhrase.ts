import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import { hasWalletInKeychain } from "./walletStorage";

export function useHasSeedPhrase() {
  const [hasSeedPhrase, setHasSeedPhrase] = useState<boolean | undefined>(undefined);

  const checkKeychain = useCallback(async () => {
    try {
      const exists = await hasWalletInKeychain();
      setHasSeedPhrase(exists);
    } catch (error) {
      console.error('Error checking keychain:', error);
      setHasSeedPhrase(false);
    }
  }, []);

  // Первоначальная проверка при монтировании
  useEffect(() => {
    checkKeychain();
  }, [checkKeychain]);

  // Перепроверка при каждом возврате на экран (например, после создания кошелька),
  // т.к. экран /wallet может не перемонтироваться при навигации
  useFocusEffect(
    useCallback(() => {
      checkKeychain();
    }, [checkKeychain])
  );

  return hasSeedPhrase;
}
