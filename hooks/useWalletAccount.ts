import { useCallback, useEffect, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
    ExchangeId,
    getConfiguredExchanges,
} from "../utils/exchange/exchangeApiStorage";
import {
    getLastWalletAccount,
    setLastWalletAccount,
    WalletAccount,
} from "../utils/seed/walletMmkvStorage";

/**
 * Управляет активным счётом на экране Wallet (CeFi / DeFi).
 *
 * При открытии экрана восстанавливает последний открытый счёт
 * из внутреннего хранилища (MMKV) и при каждом переключении сохраняет его.
 * Дополнительно отслеживает, какие API-ключи бирж добавлены
 * (нужно для режима CeFi).
 *
 * DeFi временно отключён: какой бы счёт ни был сохранён ранее,
 * экран всегда открывается в режиме CeFi, а переключение на "defi" игнорируется.
 */
export function useWalletAccount() {
    const [account, setAccountState] = useState<WalletAccount | undefined>(undefined);
    const [exchanges, setExchanges] = useState<ExchangeId[]>([]);

    const load = useCallback(() => {
        try {
            const stored = getLastWalletAccount();
            // DeFi временно отключён — нормализуем сохранённое значение к CeFi
            setAccountState(stored === "defi" ? "cefi" : stored);
            setExchanges(getConfiguredExchanges());
        } catch (error) {
            console.error("Error loading wallet account:", error);
            setAccountState("cefi");
            setExchanges([]);
        }
    }, []);

    // Первоначальная проверка при монтировании
    useEffect(() => {
        load();
    }, [load]);

    // Перечитываем при каждом возврате на экран (например, после сохранения
    // API-ключей бирж в настройках), т.к. /wallet может не перемонтироваться
    useFocusEffect(
        useCallback(() => {
            load();
        }, [load])
    );

    const setAccount = useCallback((next: WalletAccount) => {
        // DeFi временно отключён — переключение на него игнорируется
        if (next === "defi") return;
        setLastWalletAccount(next);
        setAccountState(next);
    }, []);

    return {
        /** Активный счёт; undefined — пока ещё не загружен */
        account,
        /** true — последний счёт восстановлен из хранилища */
        isAccountLoaded: account !== undefined,
        /** Биржи, для которых добавлены API-ключи */
        exchanges,
        /** true — хотя бы для одной биржи добавлены API-ключи */
        hasExchangeKeys: exchanges.length > 0,
        setAccount,
    };
}
