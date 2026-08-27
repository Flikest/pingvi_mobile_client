import { DashPathEffect, Group, Line, Rect, Text as SkiaText, useFont } from "@shopify/react-native-skia";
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
    const targetSpacing = 50;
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
    const fontSize = 10;
    const ITEM_HEIGHT = padding + fontSize;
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
    const rightPadding = props.canvasWidth * 0.18;
    const textRightMargin = 20;
    
    return (
        <Group>
            {priceLabels.map((label, index) => {
                const priceText = label.price.toFixed(decimalPlaces);
                
                return (
                    <Group key={`price-${label.price}-${index}`}>
                        <Line
                            p1={{ x: 0, y: label.y }}
                            p2={{ x: props.canvasWidth - rightPadding - 5, y: label.y }}
                            color="#696969"
                            strokeWidth={0.3}
                            opacity={0.3}
                        />
                        
                        <SkiaText
                            text={priceText}
                            font={font}
                            x={props.canvasWidth - rightPadding - textRightMargin}
                            y={label.y + fontSize / 3}
                            color="#9CA3AF"
                        />
                    </Group>
                );
            })}
            
            <Group>
                <Line
                    p1={{ x: 0, y: priceToY(lastCandle.close) }}
                    p2={{ x: props.canvasWidth - rightPadding - 5, y: priceToY(lastCandle.close) }}
                    color={isBearish ? props.colorBearishCandle : props.colorBullishCandle}
                    strokeWidth={1}
                    strokeCap="round"
                >
                    <DashPathEffect intervals={[8, 4]} />
                </Line>
                
                <Rect
                    x={props.canvasWidth - rightPadding - textRightMargin - 10}
                    y={priceToY(lastCandle.close) - ITEM_HEIGHT / 2}
                    width={rightPadding + 10}
                    height={ITEM_HEIGHT}
                    color={isBearish ? props.colorBearishCandle : props.colorBullishCandle}
                
                />
                
                <SkiaText
                    text={lastCandle.close.toFixed(decimalPlaces)}
                    font={font}
                    x={props.canvasWidth - rightPadding - textRightMargin}
                    y={priceToY(lastCandle.close) + fontSize / 3}
                    color="#0a0c10"
                />
            </Group>
        </Group>
    );
}
