import { useEffect, useState } from "react";
import { hasWalletInKeychain } from "./walletStorage";

export function useHasSeedPhrase() {
  const [hasSeedPhrase, setHasSeedPhrase] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    const checkKeychain = async () => {
      try {
        const exists = await hasWalletInKeychain();
        setHasSeedPhrase(exists);
      } catch (error) {
        console.error('Error checking keychain:', error);
        setHasSeedPhrase(false);
      }
    };

    checkKeychain();
  }, []);

  return hasSeedPhrase;
}
