import { generateMnemonic, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english.js';

export async function generateSeedPhrase() {
    const mnemonic = generateMnemonic(wordlist, 128);

    const isValid = validateMnemonic(mnemonic, wordlist);

    if (!isValid) {
        throw new Error("erorr with validate mnemonic")
    }

    return mnemonic
}

