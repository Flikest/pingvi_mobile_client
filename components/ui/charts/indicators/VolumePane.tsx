import { Group, Rect } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import { useDerivedValue } from 'react-native-reanimated';
import { INDICATOR_STYLE } from '../../../../constants/indicators';
import { CandleDataset } from '../../../../dto/dto';
import { timeToBarX } from '../chartLayout';


type VolumeBar = {
    key: string;
    x: number;
    y: number;
    height: number;
    color: string;
};

/**
 * Volume — гистограмма объёма торгов в отдельной панели внизу канваса.
 *
 * Панель устроена так же, как RSI: по оси X она использует те же shared
 * значения cameraX/scaleX, что и свечи (<Group transform={xTransform}>),
 * поэтому бары ездят и зумятся синхронно с графиком, а по оси Y привязана
 * к низу канваса и не участвует в вертикальном масштабировании цены.
 *
 * Бары полупрозрачные и лежат поверх свечей (как в TradingView): цвет —
 * бычий/медвежий по направлению свечи. Высота пропорциональна объёму
 * относительно максимального объёма на наборе данных.
 *
 * Низ панели смещается вверх на `bottomOffset`, если под ней уже стоит
 * другая панель (RSI) — тогда панели не перекрывают друг друга.
 */
export function VolumePane(props: {
    data: CandleDataset[] | undefined;
    shouldRender: boolean;
    timeOrigin: number;
    barInterval: number;
    barStep: number;
    candleWidth: number;
    canvasWidth: number;
    canvasHeight: number;
    /** Отступ строки дат снизу: панель не залезает на оси времени. */
    bottomPadding: number;
    /** Высота соседней панели снизу (панель RSI), если она включена. */
    bottomOffset?: number;
    /** Цвет бычьей свечи (close >= open) — как у самих свечей графика. */
    colorBullish?: string;
    /** Цвет медвежьей свечи. */
    colorBearish?: string;
    cameraX: SharedValue<number>;
    scaleX: SharedValue<number>;
}) {
    const {
        data,
        shouldRender,
        timeOrigin,
        barInterval,
        barStep,
        candleWidth,
        canvasHeight,
        bottomPadding,
        bottomOffset = 0,
        colorBullish,
        colorBearish,
        cameraX,
        scaleX,
    } = props;

    const bullColor = colorBullish ?? INDICATOR_STYLE.volumeUpColor;
    const bearColor = colorBearish ?? INDICATOR_STYLE.volumeDownColor;

    // Нижняя граница панели: над строкой дат и над панелью RSI (если она есть),
    // поэтому подписи дат и показатели RSI остаются видны под гистограммой.
    const paneBottomY = canvasHeight - bottomPadding - bottomOffset;

    // Максимальный объём задаёт масштаб всей панели (0..maxVolume -> 0..высота).
    const maxVolume = useMemo(() => {
        let max = 0;
        for (const candle of data ?? []) {
            if (candle.volume > max) max = candle.volume;
        }
        return max;
    }, [data]);

    // Бары считаются на UI-потоке в мировых X (как свечи) и экранных Y
    // (панель не зависит от вертикального зума/панорамы цены).
    const bars = useMemo<VolumeBar[]>(() => {
        if (!data || maxVolume <= 0) return [];

        const result: VolumeBar[] = [];

        for (const candle of data) {
            if (candle.volume <= 0) continue;

            const relative = Math.min(1, candle.volume / maxVolume);
            const height = Math.max(1, relative * INDICATOR_STYLE.volumePaneHeight);

            result.push({
                key: `${candle.time}-${candle.volume}`,
                x: timeToBarX(candle.time, timeOrigin, barInterval, barStep),
                y: paneBottomY - height,
                height,
                color: candle.close >= candle.open ? bullColor : bearColor,
            });
        }

        return result;
    }, [data, maxVolume, timeOrigin, barInterval, barStep, paneBottomY, bullColor, bearColor]);

    // X-камера: те же translateX/scaleX, что и у свечей (transformCandles).
    const xTransform = useDerivedValue(() => [
        { translateX: cameraX.value },
        { scaleX: scaleX.value },
    ]);

    if (!shouldRender || bars.length === 0) return null;

    return (
        <>
            <Group transform={xTransform}>
                {bars.map((bar) => (
                    <Rect
                        key={bar.key}
                        x={bar.x}
                        y={bar.y}
                        width={candleWidth}
                        height={bar.height}
                        color={bar.color}
                        opacity={INDICATOR_STYLE.volumeOpacity}
                    />
                ))}
            </Group>

        </>
    );
}
