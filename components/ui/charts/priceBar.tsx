import { DashPathEffect, Group, Line, RoundedRect, Text as SkiaText } from "@shopify/react-native-skia";
import { useCallback, useMemo, useState } from "react";
import { runOnJS, SharedValue, useAnimatedReaction } from "react-native-reanimated";
import { CandleDataset } from "../../../dto/dto";
import { PriceCoordinateTransform } from "./priceCoordinateTransform";
import { measureChartText, useChartFont } from "./useChartFont";

type PriceLabel = {
    price: number;
    y: number;
};

const getOptimalPriceStep = (
    priceRange: number,
    canvasHeight: number
): number => {
    // Метки контра-скалируются вокруг якоря (counterY), поэтому кегль и расстояние
    // между метками всегда читаются в ЭКРАННЫХ пикселях. Плотность считаем от
    // высоты канваса, а НЕ от canvasHeight * scaleY:
    //  - при отдалении (scaleY → 0.3) старая формула давала maxLabels = 2…4,
    //    и на баре оставалось 2–3 метки (при maxLabels === 0 — вообще одна);
    //  - при приближении (scaleY = 5) метки шли каждые ~9 px и налезали друг
    //    на друга. Экранная дистанция теперь всегда ≈ targetSpacing.
    const targetSpacing = 35;
    const maxLabels = Math.max(Math.floor(canvasHeight / targetSpacing), 1);
    
    const rawStep = priceRange / maxLabels;
    
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const normalized = rawStep / magnitude;
    
    // Ближайшее «красивое» число (1, 2, 5, 10) по логарифмической середине,
    // а не округление вверх: кандидат выбирается по границам √2, √10, √50.
    // Иначе шаг завышался вплоть до 2.5× и количество меток проседало в 2.5 раза.
    let niceStep: number;
    if (normalized < Math.SQRT2) {
        niceStep = 1;
    } else if (normalized < Math.sqrt(10)) {
        niceStep = 2;
    } else if (normalized < Math.sqrt(50)) {
        niceStep = 5;
    } else {
        niceStep = 10;
    }
    
    return niceStep * magnitude;
};

const getDecimalPlaces = (step: number): number => {
    if (step >= 1) return 2;
    if (step >= 0.1) return 3;
    if (step >= 0.01) return 4;
    return 5;
};

export function PriceBar(props: {
    data: CandleDataset[];
    canvasHeight: number;
    canvasWidth: number;
    priceMin: number;
    priceMax: number;
    colorBullishCandle: string;
    colorBearishCandle: string;
    scaleY?: SharedValue<number>;
    cameraY?: SharedValue<number>;
}) {
    const padding = 10;
    const fontSize = 11;
    const ITEM_HEIGHT = padding + fontSize + 4;
    // useChartFont (а не useFont из Skia): грузит шрифт с ретраями и кэшем.
    // Вызов useFont(fontSize) передал бы размер как ИСТОЧНИК шрифта —
    // typeface остался бы null и подписи цен не появился бы никогда.
    const font = useChartFont(fontSize);
    const [viewportTick, setViewportTick] = useState(0);

    const bumpViewport = useCallback(() => {
        setViewportTick((tick) => tick + 1);
    }, []);

    useAnimatedReaction(
        () => ({
            cameraY: props.cameraY?.value ?? 0,
            scaleY: props.scaleY?.value ?? 1,
        }),
        (current, previous) => {
            // Без проверки на равенство реакция срабатывала на КАЖДОМ кадре
            // (prepare всегда возвращает новый объект) и график перерисовывался
            // десятки раз в секунду впустую.
            if (previous
                && current.cameraY === previous.cameraY
                && current.scaleY === previous.scaleY) {
                return;
            }

            runOnJS(bumpViewport)();
        },
        [props.cameraY, props.scaleY]
    );

    const priceTransform = useMemo(
        () => new PriceCoordinateTransform(props.priceMin, props.priceMax, props.canvasHeight),
        [props.priceMin, props.priceMax, props.canvasHeight]
    );

    const { priceLabels, priceStep } = useMemo(() => {
        void viewportTick;

        const currentScaleY = props.scaleY?.value ?? 1;
        const currentCameraY = props.cameraY?.value ?? 0;

        const topWorldY = -currentCameraY / currentScaleY;
        const bottomWorldY = (props.canvasHeight - currentCameraY) / currentScaleY;

        const topPrice = priceTransform.yToPrice(topWorldY);
        const bottomPrice = priceTransform.yToPrice(bottomWorldY);

        const minVisiblePrice = Math.min(topPrice, bottomPrice);
        const maxVisiblePrice = Math.max(topPrice, bottomPrice);
        const visiblePriceRange = Math.max(maxVisiblePrice - minVisiblePrice, Number.EPSILON);

        const buffer = visiblePriceRange * 0.5;
        const extendedMin = minVisiblePrice - buffer;
        const extendedMax = maxVisiblePrice + buffer;

        const step = getOptimalPriceStep(visiblePriceRange, props.canvasHeight);
        const startPrice = Math.floor(extendedMin / step) * step;
        const labels: PriceLabel[] = [];

        for (let price = startPrice; price <= extendedMax + step; price += step) {
            labels.push({
                price,
                // Мировая координата: позицию двигает группа канваса на UI-потоке
                // (кадр в кадр со свечами), а рост глифа компенсирует counterY
                y: priceTransform.priceToY(price),
            });
        }

        return { priceLabels: labels, priceStep: step };
    }, [
        viewportTick,
        priceTransform,
        props.canvasHeight,
        props.scaleY,
        props.cameraY,
    ]);

    // Без шрифта компонент НЕ пропадает целиком: сетка и бейдж текущей цены
    // рисуются сразу, а текст появляется сам, когда шрифт удалось загрузить.
    if (props.data.length === 0) {
        return null;
    }

    const lastCandle = props.data[props.data.length - 1];
    const isBearish = lastCandle.open > lastCandle.close;
    const currentScaleY = props.scaleY?.value ?? 1;
    // Мировая координата: масштаб Y применяет группа канваса (UI-поток)
    const priceToY = (price: number) => priceTransform.priceToY(price);

    // Counter-масштаб вокруг якоря метки: внешняя группа умножает всё на scaleY,
    // вложенная делит на тот же scaleY — глифы и штрихи рисуются в исходном
    // кегле/толщине, а ЯКОРЬ (позиция метки) проходит через обе трансформации
    // без изменений: screen = anchor * scaleY + cameraY.
    const invScaleY = 1 / (currentScaleY || 1);
    const counterY = (anchorY: number) => [
        { translateY: anchorY * (1 - invScaleY) },
        { scaleY: invScaleY },
    ];
    const decimalPlaces = getDecimalPlaces(priceStep);

    let maxTextWidth = 0;
    for (const label of priceLabels) {
        const text = label.price.toFixed(decimalPlaces);
        const textWidth = measureChartText(font, text, fontSize);
        if (textWidth > maxTextWidth) {
            maxTextWidth = textWidth;
        }
    }
    
    const RIGHT_PADDING = Math.min(
        maxTextWidth + 45,
        props.canvasWidth * 0.35
    );
    
    const TEXT_OFFSET = 12;
    const textX = props.canvasWidth - RIGHT_PADDING + TEXT_OFFSET;
    
    const lastLabelText = priceLabels.length > 0 
        ? priceLabels[priceLabels.length - 1].price.toFixed(decimalPlaces) 
        : '';
    const lastTextWidth = measureChartText(font, lastLabelText, fontSize);
    const finalTextX = Math.min(textX, props.canvasWidth - lastTextWidth - 8);
    
    const gridColor = "#3A3A5A";
    const textColor = "#787B86";
    const highlightColor = isBearish ? props.colorBearishCandle : props.colorBullishCandle;
    
    return (
        <Group>
            {priceLabels.map((label, index) => {
                const priceText = label.price.toFixed(decimalPlaces);
                const textWidth = measureChartText(font, priceText, fontSize);
                
                if (finalTextX + textWidth > props.canvasWidth - 5) {
                    return null;
                }
                
                return (
                    <Group key={`price-${label.price}-${index}`} transform={counterY(label.y)}>
                        <Line
                            p1={{ x: 0, y: label.y }}
                            p2={{ x: props.canvasWidth - RIGHT_PADDING + 8, y: label.y }}
                            color={gridColor}
                            strokeWidth={0.5}
                            opacity={0.4}
                        />
                        
                        {font && (
                            <SkiaText
                                text={priceText}
                                font={font}
                                x={finalTextX}
                                y={label.y + fontSize / 3}
                                color={textColor}
                            />
                        )}
                    </Group>
                );
            })}
            
            <Group transform={counterY(priceToY(lastCandle.close))}>
                <Line
                    p1={{ x: 0, y: priceToY(lastCandle.close) }}
                    p2={{ x: props.canvasWidth - RIGHT_PADDING + 8, y: priceToY(lastCandle.close) }}
                    color={highlightColor}
                    strokeWidth={1.5}
                    strokeCap="round"
                >
                    <DashPathEffect intervals={[6, 4]} />
                </Line>
                
                <RoundedRect
                    x={props.canvasWidth - RIGHT_PADDING - 6}
                    y={priceToY(lastCandle.close) - ITEM_HEIGHT / 2}
                    width={RIGHT_PADDING + 6}
                    height={ITEM_HEIGHT}
                    color={highlightColor}
                    opacity={0.9}
                    r={2}
                />
                
                {font && (
                    <SkiaText
                        text={lastCandle.close.toFixed(decimalPlaces)}
                        font={font}
                        x={finalTextX}
                        y={priceToY(lastCandle.close) + fontSize / 3}
                        color="#FFFFFF"
                    />
                )}
            </Group>
        </Group>
    );
}
