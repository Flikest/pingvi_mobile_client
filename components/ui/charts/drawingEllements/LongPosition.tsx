import { Drawing } from '@/dto/drawings';
import { Circle, Group, Line, Rect, RoundedRect, Text, useFont } from '@shopify/react-native-skia';
import { useState } from 'react';
import { runOnJS, SharedValue, useAnimatedReaction, useDerivedValue } from 'react-native-reanimated';

// Конфиг по умолчанию для инструмента «Длинная позиция» (стиль TradingView):
// зелёная зона — прибыль (entry → TP), красная зона — риск (entry → SL).
const GREEN = "#26a69a";
const RED = "#ef5350";

const DEFAULT_CONFIG = {
    color: GREEN,
    strokeWidth: 2,
};

const LABEL_FONT_SIZE = 12;
const TITLE_FONT_SIZE = 13;

const formatPrice = (price: number): string => {
    const abs = Math.abs(price);
    if (abs >= 1000) return price.toFixed(1);
    if (abs >= 100) return price.toFixed(2);
    if (abs >= 1) return price.toFixed(4);
    return price.toPrecision(4);
};

// Соотношение риск/прибыль по умолчанию (как в TradingView: SL зеркален TP)
const RR_LABEL = "Risk/Reward 1:1";

interface LongPositionProps {
    drawing: Drawing;
    // Границы цен и высота канваса — для ценовых меток (как в TradingView)
    priceMin?: number;
    priceMax?: number;
    canvasHeight?: number;
    // Опциональная «живая» вторая точка (мировые координаты, shared values).
    // Если задана — используется вместо статической второй координаты рисунка
    p2X?: SharedValue<number>;
    p2Y?: SharedValue<number>;
}

// Инструмент «Длинная позиция» в мировых координатах (рендерится внутри группы
// с трансформацией канваса), отрисовка как в TradingView:
// - зелёная зона прибыли (entry → TP) и красная зона риска (entry → SL, зеркально);
// - линии уровней на всю ширину полосы с ценовыми метками-плашками;
// - заголовок «Long Position» и соотношение риск/прибыль.
// Первая точка — entry (левый край + уровень), вторая — TP.
export function LongPosition({ drawing, priceMin, priceMax, canvasHeight, p2X, p2Y }: LongPositionProps) {
    const font = useFont(require('@/assets/fonts/Eitai.otf'), LABEL_FONT_SIZE);
    const titleFont = useFont(require('@/assets/fonts/Eitai.otf'), TITLE_FONT_SIZE);

    const coords = drawing.coordinates;
    if (coords.length < 1) {
        return null;
    }

    const p1 = coords[0];
    // «Живая» вторая точка: если переданы p2X/p2Y (курсор) — читаем их на каждый кадр
    // в worklet, иначе используем статическую вторую координату рисунка.
    const liveP2 = useDerivedValue(() => ({
        x: p2X !== undefined ? p2X.value : coords[1]?.x ?? p1.x,
        y: p2Y !== undefined ? p2Y.value : coords[1]?.y ?? p1.y,
    }));

    // JS-копия живой точки — для ценовых плашек и подписей (JS-рендер)
    const [liveP2Js, setLiveP2Js] = useState<{ x: number; y: number } | null>(
        p2X !== undefined && p2Y !== undefined ? { x: coords[1]?.x ?? p1.x, y: coords[1]?.y ?? p1.y } : null
    );
    useAnimatedReaction(
        () => liveP2.value,
        (value) => {
            if (p2X !== undefined && p2Y !== undefined) {
                runOnJS(setLiveP2Js)({ x: value.x, y: value.y });
            }
        },
        []
    );
    const p2 = liveP2Js ?? { x: coords[1]?.x ?? p1.x, y: coords[1]?.y ?? p1.y };

    // Конфиг из payload рисунка с фолбэком на значения по умолчанию
    let config = DEFAULT_CONFIG;
    if (drawing.payload) {
        try {
            config = { ...DEFAULT_CONFIG, ...JSON.parse(drawing.payload) };
        } catch {
            config = DEFAULT_CONFIG;
        }
    }

    // Ширина полосы формируется диагональю: вторая точка (курсор/TP) задаёт
    // и уровень take-profit, и правый край полосы по времени (как в TradingView)
    const x1 = Math.min(p1.x, p2.x);
    const x2 = Math.max(p1.x, p2.x);
    const width = x2 - x1;

    // Уровни по вертикали (в мировых координатах Y растёт вниз):
    // entry — точка клика, TP — вторая точка, SL — зеркально TP относительно entry (1:1)
    const yEntry = p1.y;
    const yTp = p2.y;
    const ySl = p1.y + (p1.y - p2.y);

    // Пересчёт мирового Y в цену (для ценовых меток).
    // В мировых координатах Y=0 соответствует цене max, Y=canvasHeight — цене min
    const yToPrice = (y: number): number | null => {
        if (priceMin === undefined || priceMax === undefined || canvasHeight === undefined || canvasHeight <= 0) {
            return null;
        }
        const t = y / canvasHeight;
        return priceMax - t * (priceMax - priceMin);
    };

    const entryPrice = yToPrice(yEntry);
    const tpPrice = yToPrice(yTp);
    const slPrice = yToPrice(ySl);

    // Слишком маленькая полоса — не рисуем
    if (width < 1) {
        return null;
    }

    // Плашки ценовых меток справа (как в TradingView)
    const badgeW = 56;
    const badgeH = 16;
    const badgeX = x2 + 4;

    return (
        <Group>
            {/* Зелёная зона прибыли (entry → TP) */}
            {yTp < yEntry && (
                <Rect
                    x={x1}
                    y={yTp}
                    width={width}
                    height={yEntry - yTp}
                    color="rgba(38, 166, 154, 0.18)"
                />
            )}

            {/* Красная зона риска (entry → SL, зеркально TP) */}
            {ySl > yEntry && (
                <Rect
                    x={x1}
                    y={yEntry}
                    width={width}
                    height={ySl - yEntry}
                    color="rgba(239, 83, 80, 0.18)"
                />
            )}

            {/* Линия take-profit */}
            <Line p1={{ x: x1, y: yTp }} p2={{ x: x2, y: yTp }} color={GREEN} strokeWidth={config.strokeWidth} style="stroke" />
            {/* Линия entry */}
            <Line p1={{ x: x1, y: yEntry }} p2={{ x: x2, y: yEntry }} color="#B2B5BE" strokeWidth={config.strokeWidth} style="stroke" />
            {/* Линия stop-loss */}
            <Line p1={{ x: x1, y: ySl }} p2={{ x: x2, y: ySl }} color={RED} strokeWidth={config.strokeWidth} style="stroke" />
            {/* Боковые границы полосы */}
            <Line p1={{ x: x1, y: yTp }} p2={{ x: x1, y: ySl }} color="#B2B5BE" strokeWidth={config.strokeWidth} style="stroke" />
            <Line p1={{ x: x2, y: yTp }} p2={{ x: x2, y: ySl }} color="#B2B5BE" strokeWidth={config.strokeWidth} style="stroke" />

            {/* Заголовок и соотношение риск/прибыль */}
            {titleFont ? (
                <Text x={x1 + 6} y={(yTp + yEntry) / 2 - 4} text="Long Position" font={titleFont} color="#FFFFFF" />
            ) : null}
            {font ? (
                <Text x={x1 + 6} y={(yEntry + ySl) / 2 + 4} text={RR_LABEL} font={font} color="#FFFFFF" />
            ) : null}

            {/* Ценовая метка take-profit (зелёная плашка) */}
            {tpPrice !== null && font ? (
                <Group>
                    <RoundedRect x={badgeX} y={yTp - badgeH / 2} width={badgeW} height={badgeH} r={3} color={GREEN} />
                    <Text x={badgeX + 6} y={yTp + LABEL_FONT_SIZE * 0.36} text={formatPrice(tpPrice)} font={font} color="#FFFFFF" />
                </Group>
            ) : null}

            {/* Ценовая метка entry (серая плашка) */}
            {entryPrice !== null && font ? (
                <Group>
                    <RoundedRect x={badgeX} y={yEntry - badgeH / 2} width={badgeW} height={badgeH} r={3} color="#787B86" />
                    <Text x={badgeX + 6} y={yEntry + LABEL_FONT_SIZE * 0.36} text={formatPrice(entryPrice)} font={font} color="#FFFFFF" />
                </Group>
            ) : null}

            {/* Ценовая метка stop-loss (красная плашка) */}
            {slPrice !== null && font ? (
                <Group>
                    <RoundedRect x={badgeX} y={ySl - badgeH / 2} width={badgeW} height={badgeH} r={3} color={RED} />
                    <Text x={badgeX + 6} y={ySl + LABEL_FONT_SIZE * 0.36} text={formatPrice(slPrice)} font={font} color="#FFFFFF" />
                </Group>
            ) : null}

            {/* Кружок в точке входа */}
            <Circle cx={x1} cy={yEntry} r={4} color="#B2B5BE" />
        </Group>
    );
}
