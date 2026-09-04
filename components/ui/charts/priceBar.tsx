import { DashPathEffect, Group, Line, RoundedRect, Text as SkiaText, useFont } from "@shopify/react-native-skia";
import { useCallback, useMemo, useState } from "react";
import { runOnJS, SharedValue, useAnimatedReaction } from "react-native-reanimated";
import { CandleDataset } from "../../../dto/dto";
import { PriceCoordinateTransform } from "./priceCoordinateTransform";

type PriceLabel = {
    price: number;
    y: number;
};

const getOptimalPriceStep = (
    priceRange: number,
    scaleY: number,
    canvasHeight: number
): number => {
    const effectiveHeight = canvasHeight * scaleY;
    const targetSpacing = 45;
    const maxLabels = Math.floor(effectiveHeight / targetSpacing);
    
    if (maxLabels === 0) return priceRange;
    
    let rawStep = priceRange / maxLabels;
    
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const normalized = rawStep / magnitude;
    
    let niceStep: number;
    if (normalized <= 1) {
        niceStep = 1 * magnitude;
    } else if (normalized <= 2) {
        niceStep = 2 * magnitude;
    } else if (normalized <= 5) {
        niceStep = 5 * magnitude;
    } else {
        niceStep = 10 * magnitude;
    }
    
    return niceStep;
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
    const font = useFont(require('@/assets/fonts/Eitai.otf'), fontSize);
    const [viewportTick, setViewportTick] = useState(0);

    const bumpViewport = useCallback(() => {
        setViewportTick((tick) => tick + 1);
    }, []);

    useAnimatedReaction(
        () => ({
            cameraY: props.cameraY?.value ?? 0,
            scaleY: props.scaleY?.value ?? 1,
        }),
        () => {
            runOnJS(bumpViewport)();
        }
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

        const step = getOptimalPriceStep(visiblePriceRange, currentScaleY, props.canvasHeight);
        const startPrice = Math.floor(extendedMin / step) * step;
        const labels: PriceLabel[] = [];

        for (let price = startPrice; price <= extendedMax + step; price += step) {
            labels.push({
                price,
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

    if (!font || props.data.length === 0) {
        return null;
    }

    const lastCandle = props.data[props.data.length - 1];
    const isBearish = lastCandle.open > lastCandle.close;
    const priceToY = (price: number) => priceTransform.priceToY(price);
    const decimalPlaces = getDecimalPlaces(priceStep);
    
    let maxTextWidth = 0;
    for (const label of priceLabels) {
        const text = label.price.toFixed(decimalPlaces);
        const metrics = font.measureText(text);
        if (metrics && metrics.width > maxTextWidth) {
            maxTextWidth = metrics.width;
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
    const lastMetrics = font.measureText(lastLabelText);
    const lastTextWidth = lastMetrics?.width || 0;
    const finalTextX = Math.min(textX, props.canvasWidth - lastTextWidth - 8);
    
    const gridColor = "#3A3A5A";
    const textColor = "#787B86";
    const highlightColor = isBearish ? props.colorBearishCandle : props.colorBullishCandle;
    
    return (
        <Group>
            {priceLabels.map((label, index) => {
                const priceText = label.price.toFixed(decimalPlaces);
                const metrics = font.measureText(priceText);
                const textWidth = metrics?.width || 0;
                
                if (finalTextX + textWidth > props.canvasWidth - 5) {
                    return null;
                }
                
                return (
                    <Group key={`price-${label.price}-${index}`}>
                        <Line
                            p1={{ x: 0, y: label.y }}
                            p2={{ x: props.canvasWidth - RIGHT_PADDING + 8, y: label.y }}
                            color={gridColor}
                            strokeWidth={0.5}
                            opacity={0.4}
                        />
                        
                        <SkiaText
                            text={priceText}
                            font={font}
                            x={finalTextX}
                            y={label.y + fontSize / 3}
                            color={textColor}
                        />
                    </Group>
                );
            })}
            
            <Group>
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
                
                <SkiaText
                    text={lastCandle.close.toFixed(decimalPlaces)}
                    font={font}
                    x={finalTextX}
                    y={priceToY(lastCandle.close) + fontSize / 3}
                    color="#FFFFFF"
                />
            </Group>
        </Group>
    );
}
