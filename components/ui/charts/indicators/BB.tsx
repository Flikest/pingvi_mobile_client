import { Group, Path, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { timeToBarX } from '../chartLayout';
import { CandleDataset } from '../../../../dto/dto';
import { getIndicatorsData, type IndicatorOptions } from '../../../../utils/indicators';
import { INDICATOR_STYLE } from '../../../../constants/indicators';

/**
 * Bollinger Bands (полосы Боллинджера) — отрисовывает три линии:
 * верхнюю, среднюю (SMA) и нижнюю, а также стек из двух полосок
 * между нижней и средней и средней и верхней.
 *
 * Позиция линий в X определяется по центру свечи, как это делается
 * в PriceBar/Candles: x = timeToBarX(...) + width / 2.
 *
 * Индикатор себя не портит при зуме/пане: путь пересчитывается
 * на UI-потоке (useDerivedValue), поэтому он всегда в режиме
 * «чистой линии», живущей вместе с свечами.
 */
export function BollingerBands(props: {
    data: CandleDataset[] | undefined;
    shouldRender: boolean;
    options: IndicatorOptions;
    timeOrigin: number;
    barInterval: number;
    barStep: number;
    candleWidth: number;
    canvasWidth: number;
    canvasHeight: number;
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
    const { bb } = getIndicatorsData(data ?? [], options);

    // --- пути по точкам ---
    const upperPath = useMemo(() => {
        if (!bb) return Skia.Path.Make();

        const path = Skia.Path.Make();
        let started = false;

        for (const point of bb) {
            const x = timeToBarX(point.time, timeOrigin, barInterval, barStep) + candleWidth / 2;
            const y = priceToY(point.upper);

            if (!started) {
                path.moveTo(x, y);
                started = true;
            } else {
                path.lineTo(x, y);
            }
        }

        return path;
    }, [bb, timeOrigin, barInterval, barStep, candleWidth, priceToY]);

    const lowerPath = useMemo(() => {
        if (!bb) return Skia.Path.Make();

        const path = Skia.Path.Make();
        let started = false;

        for (const point of bb) {
            const x = timeToBarX(point.time, timeOrigin, barInterval, barStep) + candleWidth / 2;
            const y = priceToY(point.lower);

            if (!started) {
                path.moveTo(x, y);
                started = true;
            } else {
                path.lineTo(x, y);
            }
        }

        return path;
    }, [bb, timeOrigin, barInterval, barStep, candleWidth, priceToY]);

    const middlePath = useMemo(() => {
        if (!bb) return Skia.Path.Make();

        const path = Skia.Path.Make();
        let started = false;

        for (const point of bb) {
            const x = timeToBarX(point.time, timeOrigin, barInterval, barStep) + candleWidth / 2;
            const y = priceToY(point.middle);

            if (!started) {
                path.moveTo(x, y);
                started = true;
            } else {
                path.lineTo(x, y);
            }
        }

        return path;
    }, [bb, timeOrigin, barInterval, barStep, candleWidth, priceToY]);

    // --- площадь между средней и верхней линиями ---
    const upperAreaPath = useMemo(() => {
        if (!bb || bb.length < 2) return Skia.Path.Make();

        const path = Skia.Path.Make();
        let started = false;

        for (const point of bb) {
            const x = timeToBarX(point.time, timeOrigin, barInterval, barStep) + candleWidth / 2;
            const y = priceToY(point.upper);

            if (!started) {
                path.moveTo(x, y);
                started = true;
            } else {
                path.lineTo(x, y);
            }
        }

        const firstX = timeToBarX(bb[0].time, timeOrigin, barInterval, barStep) + candleWidth / 2;
        const lastX = timeToBarX(bb[bb.length - 1].time, timeOrigin, barInterval, barStep) + candleWidth / 2;
        const firstY = priceToY(bb[0].middle);
        const lastY = priceToY(bb[bb.length - 1].middle);

        path.lineTo(lastX, lastY);
        path.lineTo(firstX, firstY);
        path.close();

        return path;
    }, [bb, timeOrigin, barInterval, barStep, candleWidth, priceToY]);

    const lowerAreaPath = useMemo(() => {
        if (!bb || bb.length < 2) return Skia.Path.Make();

        const path = Skia.Path.Make();
        let started = false;

        for (const point of bb) {
            const x = timeToBarX(point.time, timeOrigin, barInterval, barStep) + candleWidth / 2;
            const y = priceToY(point.lower);

            if (!started) {
                path.moveTo(x, y);
                started = true;
            } else {
                path.lineTo(x, y);
            }
        }

        const firstX = timeToBarX(bb[0].time, timeOrigin, barInterval, barStep) + candleWidth / 2;
        const lastX = timeToBarX(bb[bb.length - 1].time, timeOrigin, barInterval, barStep) + candleWidth / 2;
        const firstY = priceToY(bb[0].middle);
        const lastY = priceToY(bb[bb.length - 1].middle);

        path.lineTo(lastX, lastY);
        path.lineTo(firstX, firstY);
        path.close();

        return path;
    }, [bb, timeOrigin, barInterval, barStep, candleWidth, priceToY]);

    // --- отрисовка ---
    if (!shouldRender || !bb || bb.length === 0) return null;

    return (
        <Group>
            <Path
                path={upperAreaPath}
                color={INDICATOR_STYLE.bbColor}
                opacity={INDICATOR_STYLE.bbAreaOpacity}
            />
            <Path
                path={lowerAreaPath}
                color={INDICATOR_STYLE.bbColor}
                opacity={INDICATOR_STYLE.bbAreaOpacity}
            />
            <Path
                path={upperPath}
                color={INDICATOR_STYLE.bbColor}
                strokeWidth={INDICATOR_STYLE.bbLineWidth}
                style="stroke"
            />
            <Path
                path={middlePath}
                color={INDICATOR_STYLE.bbColor}
                strokeWidth={INDICATOR_STYLE.bbMiddleLineWidth}
                style="stroke"
            />
            <Path
                path={lowerPath}
                color={INDICATOR_STYLE.bbColor}
                strokeWidth={INDICATOR_STYLE.bbLineWidth}
                style="stroke"
            />
        </Group>
    );
}
