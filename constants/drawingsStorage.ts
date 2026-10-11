import { createMMKV } from "react-native-mmkv";

/**
 * Отдельный экземпляр MMKV под нарисованные элементы графика.
 *
 * Хранит только сериализуемую часть Drawing (type/coordinates/payload).
 * Skia-пути кисти (SkPath) не сериализуемы и пересобираются из координат
 * через buildSmoothPath при загрузке (см. useDrawing.tsx).
 */
export const drawingsStorage = createMMKV({ id: "drawings" });

/** Текущая версия схемы хранения рисунков (задел под будущие миграции). */
export const DRAWINGS_SCHEMA_VERSION = 1;

/**
 * Ключ хранения рисунков конкретного графика: своя торговая пара + таймфрейм =
 * свой набор рисунков. Тот же ключ позже станет параметром запроса к серверу.
 */
export const getDrawingsStorageKey = (symbol: string, timeframe: string) =>
    `drawings:${symbol}:${timeframe}`;
