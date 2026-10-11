import { Group, Path, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { timeToBarX } from '../chartLayout';
import { CandleDataset } from '../../../../dto/dto';
import { getIndicatorsData, type IndicatorOptions } from '../../../../utils/indicators';
import { INDICATOR_STYLE } from '../../../../constants/indicators';

/**
 * EMA (Exponential Moving Average) — экспоненциальная скользящая средняя.
 * Одна линия по цене закрытия свечей, наложенная поверх графика,
 * как и Bollinger Bands: позиция по X считается от центра свечи
 * (x = timeToBarX(...) + candleWidth / 2).
 *
 * Расчёт выполняется в getIndicatorsData (utils/indicators.ts):
 * первое значение — SMA первых emaPeriod свечей, дальше сглаживание
 * EMA[i] = close * k + EMA[i-1] * (1 - k), k = 2 / (period + 1).
 *
 * Путь пересчитывается на UI-потоке (useMemo от world-координат),
 * поэтому линия не «отстаёт» при зуме/пане и всегда идёт вместе со свечами.
 */
export function EmaLine(props: {
    data: CandleDataset[] | undefined;
    shouldRender: boolean;
    options: IndicatorOptions;
    timeOrigin: number;
    barInterval: number;
    barStep: number;
    candleWidth: number;
    priceToY: (price: number) => number;
}) {
    const {
        data,
        shouldRender,
        options,
        timeOrigin,
        barInterval,
        barStep,
        candleWidth,
        priceToY,
    } = props;

    // --- расчёт ---
    const { ema } = useMemo(
        () => getIndicatorsData(data ?? [], options),
        [data, options],
    );

    // --- путь по точкам ---
    const emaPath = useMemo(() => {
        if (!ema) return Skia.Path.Make();

        const path = Skia.Path.Make();
        let started = false;

        for (const point of ema) {
            const x = timeToBarX(point.time, timeOrigin, barInterval, barStep) + candleWidth / 2;
            const y = priceToY(point.value);

            if (!started) {
                path.moveTo(x, y);
                started = true;
            } else {
                path.lineTo(x, y);
            }
        }

        return path;
    }, [ema, timeOrigin, barInterval, barStep, candleWidth, priceToY]);

    // --- отрисовка ---
    if (!shouldRender || !ema || ema.length === 0) return null;

    return (
        <Group>
            <Path
                path={emaPath}
                color={INDICATOR_STYLE.emaColor}
                strokeWidth={INDICATOR_STYLE.emaLineWidth}
                style="stroke"
            />
        </Group>
    );
}
