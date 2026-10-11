/**
 * Индикаторы для графика PingVi (Skia).
 *
 * Расчёт выполняется на чистых числах вне компонентов, поэтому его можно
 * тестировать отдельно и переиспользовать в разных view'ах.
 */

import type { CandleDataset } from '../dto/dto';

/** Полная структура опций индикатора, настраиваемая пользователем. */
export interface IndicatorOptions {
    bbPeriod: number;
    bbDeviation: number;
    rsiPeriod: number;
    /** Период EMA (количество свечей окна экспоненциального сглаживания). */
    emaPeriod: number;
}

/** Текущее состояние видимости индикаторов на графике. */
export interface IndicatorState {
    bb: boolean;
    rsi: boolean;
    ema: boolean;
    /** Гистограмма объёма в отдельной панели внизу канваса. */
    volume: boolean;
}

/** Точка линии Bollinger Bands, привязанная к свече по времени. */
export interface BBPoint {
    time: number;
    upper: number;
    middle: number;
    lower: number;
}

/** Точка линии RSI (0..100), привязанная к свече по времени. */
export interface RSIPoint {
    time: number;
    value: number;
}

/** Точка линии EMA (скользящая средняя по цене закрытия). */
export interface EMAPoint {
    time: number;
    value: number;
}

/**
 * Идентификаторы индикаторов. Каждый элемент считается независимым: включение
 * одного не меняет состояние другого. Нужно только добавить пару
 * параметров { период | множитель } и мета-данные ниже, и новый индикатор
 * будет готов к отрисовке.
 */
export enum IndicatorId {
    BB = 'bb',
    RSI = 'rsi',
    EMA = 'ema',
    VOLUME = 'volume',
}

/** Мета-данные индикатора: название, подсказка и нужные параметры. */
export interface IndicatorMeta {
    id: IndicatorId;
    label: string;
    hint: string;
    params: Readonly<Partial<IndicatorOptions>>;
}

/**
 * Здесь перечислены все поддерживаемые индикаторы в порядке отрисовки.
 * Важно: порядок определяет z-слой — индикаторы, рисуемые ближе к ценам
 * (сверху), должны идти раньше в этом массиве.
 */
export const INDICATOR_META: readonly IndicatorMeta[] = [
    {
        id: IndicatorId.EMA,
        label: 'EMA',
        hint: 'Exponential Moving Average',
        params: { emaPeriod: 20 },
    },
    {
        id: IndicatorId.BB,
        label: 'Bollinger Bands',
        hint: 'Bollinger Bands',
        params: { bbPeriod: 20, bbDeviation: 2 },
    },
    {
        id: IndicatorId.RSI,
        label: 'RSI',
        hint: 'Relative Strength Index',
        params: { rsiPeriod: 14 },
    },
    {
        id: IndicatorId.VOLUME,
        label: 'Volume',
        hint: 'Volume (histogram)',
        params: {},
    },
];

/**
 * Дефолтные настройки каждого индикатора. Периоды задаются в количестве
 * свечей: для BB это окно скользящей средней, а для RSI — сглаживание
 * изменений цены.
 */
export const DEFAULT_INDICATOR_OPTIONS: Readonly<IndicatorOptions> = {
    bbPeriod: 20,
    bbDeviation: 2,
    rsiPeriod: 14,
    emaPeriod: 20,
};

/** Дефолтное состояние видимости (индикаторы выключены). */
export const DEFAULT_INDICATOR_STATE: Readonly<IndicatorState> = {
    bb: false,
    rsi: false,
    ema: false,
    volume: false,
};

/**
 * Рассчитывает значения индикаторов по историческим свечам.
 *
 * Обязательное условие: для расчёта индикатора нужна данные не короче,
 * чем period + 1 (окно сглаживания + точка, в которую применяется будущее
 * значение). До этого не выдаются NaN — точки просто не рисуются.
 *
 * @param data массив свечей, отсортированных по времени по возрастанию
 * @param options настройки индикаторов
 * @returns BB: верхняя/средняя/нижняя линии, RSI: линия и значения между 0–100,
 * EMA: линия скользящей средней по цене закрытия
 */
export const getIndicatorsData = (
    data: CandleDataset[],
    options: IndicatorOptions,
): { bb?: BBPoint[]; rsi?: RSIPoint[]; ema?: EMAPoint[] } => {
    const { bbPeriod, bbDeviation, rsiPeriod, emaPeriod } = options;
    const bbPoints: BBPoint[] = [];
    const rsiPoints: RSIPoint[] = [];
    const emaPoints: EMAPoint[] = [];

    // --- Боллинджер-полосы ---
    if (bbPeriod >= 2 && bbDeviation >= 0 && data.length >= bbPeriod) {
        let smaSum = 0;

        for (let i = 0; i < data.length; i++) {
            const close = data[i].close;
            smaSum += close;

            if (i >= bbPeriod) {
                smaSum -= data[i - bbPeriod].close;
            }

            if (i >= bbPeriod - 1) {
                const middle = smaSum / bbPeriod;
                let varianceSum = 0;

                for (let j = i - bbPeriod + 1; j <= i; j++) {
                    const diff = data[j].close - middle;
                    varianceSum += diff * diff;
                }

                const std = Math.sqrt(varianceSum / bbPeriod);
                bbPoints.push({
                    time: data[i].time,
                    upper: middle + bbDeviation * std,
                    middle,
                    lower: middle - bbDeviation * std,
                });
            }
        }
    }

    // --- RSI (сглаживание Уолмера) ---
    if (rsiPeriod >= 2 && data.length >= rsiPeriod + 1) {
        const gains: number[] = [];
        const losses: number[] = [];

        for (let i = 1; i < data.length; i++) {
            const change = data[i].close - data[i - 1].close;
            gains.push(change > 0 ? change : 0);
            losses.push(change < 0 ? -change : 0);
        }

        let avgGain = 0;
        let avgLoss = 0;
        for (let i = 0; i < rsiPeriod; i++) {
            avgGain += gains[i] ?? 0;
            avgLoss += losses[i] ?? 0;
        }
        avgGain /= rsiPeriod;
        avgLoss /= rsiPeriod;

        // В случае отсутствия убытков (дороговизна) RSI нельзя поделить на 0:
        // принимаем максимальное значение 100.
        if (avgLoss === 0) {
            rsiPoints.push({ time: data[rsiPeriod].time, value: 100 });
        } else {
            let rs = avgGain / avgLoss;
            rsiPoints.push({ time: data[rsiPeriod].time, value: 100 - 100 / (1 + rs) });
        }

        for (let i = rsiPeriod; i < gains.length; i++) {
            avgGain = (avgGain * (rsiPeriod - 1) + gains[i]!) / rsiPeriod;
            avgLoss = (avgLoss * (rsiPeriod - 1) + losses[i]!) / rsiPeriod;
            const rs = avgGain / avgLoss;
            rsiPoints.push({ time: data[i + 1].time, value: 100 - 100 / (1 + rs) });
        }
    }

    // --- EMA (экспоненциальная скользящая средняя) ---
    // Первое значение — SMA первых emaPeriod свечей («прогрев» окна),
    // дальше сглаживание с коэффициентом k = 2 / (period + 1):
    // EMA[i] = close * k + EMA[i-1] * (1 - k). До прогрева точки не рисуются.
    if (emaPeriod >= 2 && data.length >= emaPeriod + 1) {
        const k = 2 / (emaPeriod + 1);
        let ema = 0;

        for (let i = 0; i < emaPeriod; i++) {
            ema += data[i].close;
        }
        ema /= emaPeriod;
        emaPoints.push({ time: data[emaPeriod - 1].time, value: ema });

        for (let i = emaPeriod; i < data.length; i++) {
            ema = data[i].close * k + ema * (1 - k);
            emaPoints.push({ time: data[i].time, value: ema });
        }
    }

    return {
        bb: bbPoints.length > 0 ? bbPoints : undefined,
        rsi: rsiPoints.length > 0 ? rsiPoints : undefined,
        ema: emaPoints.length > 0 ? emaPoints : undefined,
    };
};

/** Проверяет, хватает ли данных для расчёта индикатора с заданным периодом. */
export const canCalculateIndicator = (data: CandleDataset[], period: number): boolean =>
    data.length >= period + 1;

export default getIndicatorsData;
