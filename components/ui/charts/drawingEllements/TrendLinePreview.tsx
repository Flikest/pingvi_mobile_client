import { Line } from '@shopify/react-native-skia';
import { useDerivedValue, SharedValue } from 'react-native-reanimated';

/**
 * Предпросмотр линии тренда в реальном времени:
 * «живой» сегмент от первой зафиксированной точки до текущей позиции
 * курсора (worldX/worldY — shared values), отрисовывается внутри
 * Group с transformCandles, поэтому координаты — мировые.
 */
export function TrendLinePreview({
    startX,
    startY,
    cursorX,
    cursorY,
}: {
    startX: number;
    startY: number;
    cursorX: SharedValue<number>;
    cursorY: SharedValue<number>;
}) {
    const end = useDerivedValue(() => ({ x: cursorX.value, y: cursorY.value }));

    return (
        <Line
            p1={{ x: startX, y: startY }}
            p2={end}
            color="#2962FF"
            strokeWidth={2}
            style="stroke"
            opacity={0.7}
        />
    );
}
