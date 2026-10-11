import { Circle, Group, Line, Text, useFont } from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { SharedValue, useDerivedValue, useAnimatedReaction, runOnJS } from 'react-native-reanimated';
import { PriceCoordinateTransform } from '../priceCoordinateTransform';

// Базовые уровни Фибоначчи
export const FIBONACCI_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

// Зеркальные расширенные уровни (расширение за пределы 0..1, как в TradingView)
export const FIBONACCI_EXTENDED_LEVELS = [1.272, 1.414, 1.618, 2.0];

// Цвета уровней (в стиле TradingView)
const LEVEL_COLORS: Record<string, string> = {
    "0": "#787B86",
    "0.236": "#F23645",
    "0.382": "#FF9800",
    "0.5": "#4CAF50",
    "0.618": "#089981",
    "0.786": "#B39DDB",
    "1": "#787B86",
    "1.272": "#F23645",
    "1.414": "#FF9800",
    "1.618": "#4CAF50",
    "2.0": "#787B86",
};

const DEFAULT_CONFIG = {
    color: "#2962FF",
    strokeWidth: 2,
    levels: FIBONACCI_LEVELS,
};

const LABEL_FONT_SIZE = 12;
const LABEL_BASELINE_OFFSET = 4;

export interface FibonacciConfig {
    color?: string;
    strokeWidth?: number;
    levels?: number[];
    // Явный режим (для обратной совместимости и расширения), по умолчанию — TV-подобный
    mode?: 'tradingview' | 'classic';
}

interface FibonacciProps {
    // Якорные точки в мировых координатах графика
    p1: { x: number; y: number };
    p2: { x: number; y: number };
    // Трансформация канваса (мир -> экран); без неё считается identity
    cameraX?: SharedValue<number>;
    cameraY?: SharedValue<number>;
    scaleX?: SharedValue<number>;
    scaleY?: SharedValue<number>;
    // Ширина канваса на экране: уровни — прямые через весь канвас;
    // если не задана, уровни не рисуются (чтобы не уходить в бесконечность)
    canvasWidth?: number;
    // Высота канваса для пересчёта мировых координат в цены
    canvasHeight?: number;
    // Границы цен для подписей цен у уровней
    priceMin?: number;
    priceMax?: number;
    // Конфигурация из payload рисунка (цвет, толщина, уровни, режим)
    payload?: string;
    // Опциональная «живая» вторая точка (мировые координаты, shared values).
    // Если задана — используется вместо статического p2 (предпросмотр в реальном времени)
    p2X?: SharedValue<number>;
    p2Y?: SharedValue<number>;
    // Опциональное live-смещение перетаскивания (мировые координаты, shared values).
    // Задаётся только у рисунка, который тянут: якоря и уровни едут за пальцем без
    // ре-рендера Chart, а итоговые координаты применяются при отпускании.
    offsetX?: SharedValue<number>;
    offsetY?: SharedValue<number>;
}

const formatPrice = (price: number): string => {
    const abs = Math.abs(price);
    if (abs >= 1000) return price.toFixed(1);
    if (abs >= 100) return price.toFixed(2);
    if (abs >= 1) return price.toFixed(4);
    return price.toPrecision(4);
};

interface FibonacciLevelProps {
    level: number;
    yWorld: number;
    /** Live-смещение перетаскивания по Y в мировых координатах (0, если рисунок не тянут) */
    offsetY?: SharedValue<number>;
    label: string;
    labelPrice?: string;
    lineX1: SharedValue<number>;
    lineX2: SharedValue<number>;
    canvasWidth: number;
    camY: SharedValue<number>;
    scY: SharedValue<number>;
    font: ReturnType<typeof useFont>;
    textColor: string;
    labelAnchor: 'left' | 'right';
}

// Один горизонтальный уровень: отрезок ограниченной длины, как в TradingView
function FibonacciLevel({ level, yWorld, offsetY, label, labelPrice, lineX1, lineX2, camY, scY, font, canvasWidth, textColor, labelAnchor }: FibonacciLevelProps) {
    const levelColor = LEVEL_COLORS[String(level)] ?? DEFAULT_CONFIG.color;

    // Y уровня на экране (в мировых координатах Y растёт вниз).
    // offsetY — live-смещение перетаскивания: уровень едет за пальцем на UI-потоке,
    // без ре-рендера React-компонента
    const levelY = useDerivedValue(
        () => (yWorld + (offsetY !== undefined ? offsetY.value : 0)) * scY.value + camY.value
    );

    // Отрезок уровня — конечная длина, а не линия через весь канвас
    const lineP1 = useDerivedValue(() => ({ x: lineX1.value, y: levelY.value }));
    const lineP2 = useDerivedValue(() => ({ x: lineX2.value, y: levelY.value }));

    // Подпись привязана к началу отрезка уровня (lineX1) с небольшим отступом,
    // чтобы цифры шли рядом с прямыми уровнями, и не уходила за пределы канваса
    const textY = useDerivedValue(() => levelY.value - LABEL_BASELINE_OFFSET);

    const displayText = labelPrice ? `${label} ${labelPrice}` : label;
    const textWidth = displayText.length * LABEL_FONT_SIZE * 0.55;

    const labelX = useDerivedValue(() => {
        const pad = LABEL_BASELINE_OFFSET;
        let x = lineX1.value;
        if (x < pad) x = pad;
        if (x > canvasWidth - textWidth - pad) x = canvasWidth - textWidth - pad;
        return x;
    });

    return (
        <Group>
            <Line
                p1={lineP1}
                p2={lineP2}
                color={levelColor}
                strokeWidth={1}
                style="stroke"
            />
            {font && (
                <Text
                    x={labelX}
                    y={textY}
                    text={displayText}
                    font={font}
                    color={textColor}
                />
            )}
        </Group>
    );
}

// Зона между двумя мировыми Y (горизонтальный отрезок ограниченной длины)

export function Fibonacci({ p1, p2, p2X, p2Y, offsetX, offsetY, cameraX, cameraY, scaleX, scaleY, canvasWidth, canvasHeight, priceMin, priceMax, payload }: FibonacciProps) {
    const font = useFont(require('@/assets/fonts/Eitai.otf'), LABEL_FONT_SIZE);

    const config = useMemo(() => {
        let parsed: Partial<FibonacciConfig> = {};
        if (payload) {
            try {
                parsed = JSON.parse(payload);
            } catch {
                parsed = {};
            }
        }

        // По умолчанию — режим «как в TradingView»
        const mode = parsed.mode || 'tradingview';

        return {
            color: parsed.color || DEFAULT_CONFIG.color,
            strokeWidth: parsed.strokeWidth || DEFAULT_CONFIG.strokeWidth,
            levels: Array.isArray(parsed.levels) && parsed.levels.length > 0 ? parsed.levels : DEFAULT_CONFIG.levels,
            mode,
        };
    }, [payload]);

    // Для режима «как в TradingView» автоматически добавляем зеркальные уровни
    const effectiveLevels = useMemo(() => {
        if (config.mode === 'classic') {
            return config.levels;
        }

        const baseSet = new Set(config.levels);
        const extended = FIBONACCI_EXTENDED_LEVELS.filter((l) => !baseSet.has(l));
        return [...config.levels, ...extended];
    }, [config.levels, config.mode]);

    // Трансформация по умолчанию — identity (если shared values не переданы)
    const zero = useDerivedValue(() => 0);
    const one = useDerivedValue(() => 1);
    const camX = cameraX ?? zero;
    const camY = cameraY ?? zero;
    const scX = scaleX ?? one;
    const scY = scaleY ?? one;

    // «Живая» вторая точка: если переданы p2X/p2Y (курсор) — читаем их,
    // иначе используем статическую p2. Чтение происходит на каждый кадр в worklet,
    // поэтому весь предпросмотр двигается в реальном времени.
    const liveP2 = useDerivedValue(() => {
        if (p2X !== undefined && p2Y !== undefined) {
            return { x: p2X.value, y: p2Y.value };
        }
        return { x: p2.x, y: p2.y };
    });

    // JS-копия живого p2 — для пересчёта ценовых подписей (labels — useMemo/state)
    const [liveP2Js, setLiveP2Js] = useState<{ x: number; y: number } | null>(
        p2X !== undefined && p2Y !== undefined ? { x: p2.x, y: p2.y } : null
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
    const effectiveP2 = liveP2Js ?? p2;


    // JS-зеркало live-смещения перетаскивания: цена в подписях уровней считается в JS
    // (useMemo), поэтому смещение нужно и на стороне React
    const [dragOffsetJs, setDragOffsetJs] = useState({ x: 0, y: 0 });
    useAnimatedReaction(
        () => ({
            x: offsetX !== undefined ? offsetX.value : 0,
            y: offsetY !== undefined ? offsetY.value : 0,
        }),
        (value) => {
            if (offsetX !== undefined || offsetY !== undefined) {
                runOnJS(setDragOffsetJs)(value);
            }
        },
        [offsetX, offsetY]
    );

    // Якорные точки в экранных координатах — пересчитываются на каждый кадр,
    // поэтому рисунок двигается в реальном времени при панорамировании, зуме и drag
    const screenP1 = useDerivedValue(() => ({
        x: (p1.x + (offsetX !== undefined ? offsetX.value : 0)) * scX.value + camX.value,
        y: (p1.y + (offsetY !== undefined ? offsetY.value : 0)) * scY.value + camY.value,
    }));
    const screenP2 = useDerivedValue(() => ({
        x: (liveP2.value.x + (offsetX !== undefined ? offsetX.value : 0)) * scX.value + camX.value,
        y: (liveP2.value.y + (offsetY !== undefined ? offsetY.value : 0)) * scY.value + camY.value,
    }));
    const p1ScreenX = useDerivedValue(() => screenP1.value.x);
    const p1ScreenY = useDerivedValue(() => screenP1.value.y);
    const p2ScreenX = useDerivedValue(() => screenP2.value.x);
    const p2ScreenY = useDerivedValue(() => screenP2.value.y);

    // Ширина канваса для уровней; если неизвестна — уровни не рисуем,
    // чтобы прямые и подписи не уходили в бесконечность
    const levelCanvasWidth = canvasWidth !== undefined && canvasWidth > 0 ? canvasWidth : 0;

    // Отрезок уровней и зон привязан к якорям, а не проходит через весь канвас.
    // В TradingView уровни — конечные отрезки, поэтому здесь вычисляем длину
    // относительно расстояния между якорями + небольшое расширение по краям.
    const anchorMinX = useDerivedValue(() => Math.min(screenP1.value.x, screenP2.value.x));
    const anchorMaxX = useDerivedValue(() => Math.max(screenP1.value.x, screenP2.value.x));

    // Расширение отрезка: минимальная фиксированная длина + доля расстояния между якорями
    const MIN_LEVEL_EXTEND = 18;
    const LEVEL_EXTEND_RATIO = 0.22;
    const lineExtend = useDerivedValue(() => {
        const anchorLen = Math.max(anchorMaxX.value - anchorMinX.value, 0);
        return Math.max(MIN_LEVEL_EXTEND, anchorLen * LEVEL_EXTEND_RATIO);
    });

    const lineX1 = useDerivedValue(() => {
        const start = anchorMinX.value - lineExtend.value;
        if (levelCanvasWidth === 0) return start;
        if (start < 0) return 0;
        if (start > levelCanvasWidth) return levelCanvasWidth;
        return start;
    });
    const lineX2 = useDerivedValue(() => {
        const end = anchorMaxX.value + lineExtend.value;
        if (levelCanvasWidth === 0) return end;
        if (end > levelCanvasWidth) return levelCanvasWidth;
        if (end < 0) return 0;
        return end;
    });

    // Подписи уровней с ценами (пересчёт цены — по той же логике, что и у свечей)
    const labels = useMemo(() => {
        let priceTransform: PriceCoordinateTransform | null = null;
        if (priceMin !== undefined && priceMax !== undefined && canvasHeight !== undefined && canvasHeight > 0) {
            priceTransform = new PriceCoordinateTransform(priceMin, priceMax, canvasHeight);
        }

        return effectiveLevels.map((level) => {
            // Уровень смещается вместе с перетаскиванием (см. offsetY в FibonacciLevel)
            const yWorld = p1.y + (effectiveP2.y - p1.y) * level + dragOffsetJs.y;
            const price = priceTransform ? priceTransform.yToPrice(yWorld) : null;
            const labelPrice = price !== null ? formatPrice(price) : undefined;
            const percentage = `${(level * 100).toFixed(1)}%`;
            return {
                level,
                label: percentage,
                labelPrice,
            };
        });
    }, [effectiveLevels, p1.y, effectiveP2.y, dragOffsetJs.y, priceMin, priceMax, canvasHeight]);

    // Цвет текста уровней (в TV обычно белый на тёмном фоне)
    const textColor = '#FFFFFF';

    return (
        <Group>
            {/* Диагональная линия между якорями (трендовая линия) */}
            <Line
                p1={screenP1}
                p2={screenP2}
                color={config.color}
                strokeWidth={config.strokeWidth}
                style="stroke"
            />

            {/* Горизонтальные уровни — отрезки ограниченной длины, подписи слева */}
            {levelCanvasWidth > 0 && labels.map((item) => (
                <FibonacciLevel
                    key={`fib-level-${item.level}`}
                    level={item.level}
                    yWorld={p1.y + (effectiveP2.y - p1.y) * item.level}
                    offsetY={offsetY}
                    label={item.label}
                    labelPrice={item.labelPrice}
                    lineX1={lineX1}
                    lineX2={lineX2}
                    camY={camY}
                    scY={scY}
                    font={font}
                    textColor={textColor}
                    labelAnchor="left" canvasWidth={canvasWidth as number}
                />
            ))}

            {/* Якорные точки — поверх уровней */}
            <Circle cx={p1ScreenX} cy={p1ScreenY} r={4} color={config.color} />
            <Circle cx={p2ScreenX} cy={p2ScreenY} r={4} color={config.color} />
        </Group>
    );
}
