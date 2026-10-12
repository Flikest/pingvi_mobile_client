import { createMMKV } from "react-native-mmkv";

/**
 * Отдельный экземпляр MMKV под API-ключи централизованных бирж (CeFi).
 *
 * Хранит apiKey и secretKey для подключённых бирж (пока OKX и ByBit).
 * Ключи нужны, чтобы показывать балансы и позиции биржи на экране Wallet
 * в режиме CeFi.
 *
 * TODO: при появлении бэкенда — отправлять ключи на сервер для подписанных
 * запросов к биржам или подписывать запросы на клиенте.
 */
export const exchangeApiMmkvStorage = createMMKV({ id: "exchange_api" });

/** Поддерживаемые централизованные биржи */
export const EXCHANGE_IDS = ["okx", "bybit"] as const;
export type ExchangeId = (typeof EXCHANGE_IDS)[number];

/** Человекочитаемые названия бирж */
export const EXCHANGE_NAMES: Record<ExchangeId, string> = {
  okx: "OKX",
  bybit: "ByBit",
};

/** Сохранённые учётные данные биржи */
export interface ExchangeApiKeys {
  exchange: ExchangeId;
  apiKey: string;
  secretKey: string;
}

const apiKeyOf = (exchange: ExchangeId): string => `${exchange}_api_key`;
const secretKeyOf = (exchange: ExchangeId): string => `${exchange}_secret_key`;

/**
 * Сохраняет (или перезаписывает) API-ключи биржи во внутреннем хранилище
 */
export const saveExchangeApiKeys = (
  exchange: ExchangeId,
  apiKey: string,
  secretKey: string
): boolean => {
  try {
    exchangeApiMmkvStorage.set(apiKeyOf(exchange), apiKey.trim());
    exchangeApiMmkvStorage.set(secretKeyOf(exchange), secretKey.trim());

    console.log(`${EXCHANGE_NAMES[exchange]} API keys saved to MMKV`);
    return true;
  } catch (error) {
    console.error(`Error saving ${exchange} API keys to MMKV:`, error);
    return false;
  }
};

/**
 * Читает сохранённые API-ключи биржи.
 * Возвращает null, если ключи не сохранены или данные неполные.
 */
export const getExchangeApiKeys = (exchange: ExchangeId): ExchangeApiKeys | null => {
  try {
    const apiKey = exchangeApiMmkvStorage.getString(apiKeyOf(exchange));
    const secretKey = exchangeApiMmkvStorage.getString(secretKeyOf(exchange));

    if (!apiKey || !secretKey) {
      return null;
    }

    return { exchange, apiKey, secretKey };
  } catch (error) {
    console.error(`Error reading ${exchange} API keys from MMKV:`, error);
    return null;
  }
};

/**
 * Проверяет, добавлены ли API-ключи биржи
 */
export const hasExchangeApiKeys = (exchange: ExchangeId): boolean => {
  return getExchangeApiKeys(exchange) !== null;
};

/**
 * Возвращает список бирж, для которых добавлены API-ключи
 */
export const getConfiguredExchanges = (): ExchangeId[] => {
  return EXCHANGE_IDS.filter((exchange) => hasExchangeApiKeys(exchange));
};

/**
 * Удаляет API-ключи биржи из внутреннего хранилища
 */
export const removeExchangeApiKeys = (exchange: ExchangeId): boolean => {
  try {
    exchangeApiMmkvStorage.remove(apiKeyOf(exchange));
    exchangeApiMmkvStorage.remove(secretKeyOf(exchange));

    console.log(`${EXCHANGE_NAMES[exchange]} API keys removed from MMKV`);
    return true;
  } catch (error) {
    console.error(`Error removing ${exchange} API keys from MMKV:`, error);
    return false;
  }
};

/**
 * Удаляет API-ключи всех бирж
 */
export const clearAllExchangeApiKeys = (): boolean => {
  let success = true;
  for (const exchange of EXCHANGE_IDS) {
    success = removeExchangeApiKeys(exchange) && success;
  }
  return success;
};