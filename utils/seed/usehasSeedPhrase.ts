import { useEffect, useState } from "react";
import * as Keychain from 'react-native-keychain';

export function useHasSeedPhrase() {
    const [hasSeedPhrase, setHasSeedPhrase] = useState<boolean | undefined>(undefined);

    useEffect(() => {
        const checkKeychain = async () => {
            try {
                if (!Keychain || typeof Keychain.getGenericPassword !== 'function') {
                    console.log('Keychain not available yet');
                    setHasSeedPhrase(false);
                    return;
                }

                const credentials = await Keychain.getGenericPassword({ service: 'service_key' });
                setHasSeedPhrase(credentials !== false);
            } catch (error) {
                console.error('Error checking keychain:', error);
                setHasSeedPhrase(false);
            }
        };

        checkKeychain();
    }, []);

    return hasSeedPhrase;
}
