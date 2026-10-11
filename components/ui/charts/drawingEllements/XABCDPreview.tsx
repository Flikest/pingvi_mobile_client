import { Line, Circle, Group } from '@shopify/react-native-skia';
import { useDerivedValue, SharedValue } from 'react-native-reanimated';
import { Drawing } from '@/dto/drawings';

/**
 * Предпросмотр паттерна XABCD в реальном времени:
 * - рисует уже зафиксированные сегменты (между поставленными точками);
 * - рисует «живой» сегмент от последней зафиксированной точки
 *   до текущей позиции курсора (worldX/worldY — shared values).
 * Отрисовывается внутри Group с transformCandles, поэтому координаты — мировые.
 */
export function XABCDPreview({
    drawing,
    cursorX,
    cursorY,
}: {
    drawing: Drawing;
    cursorX: SharedValue<number>;
    cursorY: SharedValue<number>;
}) {
    const points = drawing.coordinates;
    if (points.length === 0) {
        return null;
    }

    const config = JSON.parse(drawing.payload);
    const color = config.color ?? '#FF6B6B';
    const strokeWidth = config.strokeWidth ?? 2;

    // «Живая» конечная точка — позиция курсора
    const cursor = useDerivedValue(() => ({ x: cursorX.value, y: cursorY.value }));

    return (
        <Group>
            {/* Зафиксированные сегменты */}
            {points.slice(1).map((p, i) => (
                <Line
                    key={`xabcd-preview-seg-${i}`}
                    p1={{ x: points[i].x, y: points[i].y }}
                    p2={{ x: p.x, y: p.y }}
                    color={color}
                    strokeWidth={strokeWidth}
                    style="stroke"
                    opacity={0.9}
                />
            ))}

            {/* «Живой» сегмент от последней точки к курсору */}
            <Line
                p1={{
                    x: points[points.length - 1].x,
                    y: points[points.length - 1].y,
                }}
                p2={cursor}
                color={color}
                strokeWidth={strokeWidth}
                style="stroke"
                opacity={0.6}
            />

            {/* Зафиксированные точки */}
            {points.map((p, i) => (
                <Circle
                    key={`xabcd-preview-pt-${i}`}
                    cx={p.x}
                    cy={p.y}
                    r={4}
                    color={color}
                />
            ))}
        </Group>
    );
}
