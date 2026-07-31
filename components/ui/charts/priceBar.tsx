import { DashPathEffect, Group, Line, Rect, Text as SkiaText, useFont } from "@shopify/react-native-skia";
import { SharedValue } from "react-native-reanimated";
import { CandleDataset } from "../../../dto/dto";
import { PriceCoordinateTransform } from "./priceCoordinateTransform";

// Тип для одной ценовой метки
type PriceLabel = {
    price: number;
    y: number;
};

// Функция для определения оптимального шага цены
const getOptimalPriceStep = (
    priceRange: number,
    scaleY: number,
    canvasHeight: number
): number => {
    const effectiveHeight = canvasHeight * scaleY;
    const targetSpacing = 50; // минимум 50px между метками
    const maxLabels = Math.floor(effectiveHeight / targetSpacing);
    
    if (maxLabels === 0) return priceRange;
    
    let rawStep = priceRange / maxLabels;
    
    // Округляем до красивых чисел: 1, 2, 5, 10, 20, 50...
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

export function PriceBar(props: {
    data: CandleDataset[];
    canvasHeight: number;
    canvasWidth: number;
    priceMin: number;
    priceMax: number;
    colorBullishCandle: string;
    colorBearishCandle: string;
    scaleY?: SharedValue<number>;
}) {
    const padding = 10;
    const fontSize = 10;
    const ITEM_HEIGHT = padding + fontSize;
    const font = useFont(require('@/assets/fonts/Eitai.otf'), fontSize);
    
    if (!font || props.data.length === 0) {
        return null;
    }

    const lastCandle = props.data[props.data.length - 1];
    const isBearish = lastCandle.open > lastCandle.close;
    
    // Используем ЕДИНУЮ формулу преобразования координат
    const priceTransform = new PriceCoordinateTransform(
        props.priceMin,
        props.priceMax,
        props.canvasHeight
    );
    
    const priceToY = (price: number) => priceTransform.priceToY(price);
    
    // Получаем текущий масштаб
    const currentScaleY = props.scaleY?.value ?? 1;
    
    // Используем реальный диапазон цен из данных
    const adjustedMinPrice = priceTransform.getMinPrice();
    const adjustedMaxPrice = priceTransform.getMaxPrice();
    
    // Определяем оптимальный шаг для основного диапазона
    const mainPriceRange = adjustedMaxPrice - adjustedMinPrice;
    const priceStep = getOptimalPriceStep(mainPriceRange, currentScaleY, props.canvasHeight);
    
    // Добавляем ровно 10 меток сверху и 10 снизу
    const labelsAbove = 10;
    const labelsBelow = 10;
    const labelMinPrice = adjustedMinPrice - (priceStep * labelsBelow);
    const labelMaxPrice = adjustedMaxPrice + (priceStep * labelsAbove);
    
    // Генерируем метки для ВСЕГО расширенного диапазона
    const startPrice = Math.floor(labelMinPrice / priceStep) * priceStep;
    const priceLabels: PriceLabel[] = [];
    
    for (let price = startPrice; price <= labelMaxPrice + priceStep; price += priceStep) {
        console.info(priceLabels.push({
            price,
            y: priceToY(price),
        }));
    }

    // Фильтруем метки чтобы они не выходили за края экрана
    const visibleLabels = priceLabels.filter(label => {
        const y = label.y;
        return y >= -props.canvasHeight * 0.1 && y <= props.canvasHeight * 1.1;
    });
    
    // Определяем количество знаков после запятой
    const getDecimalPlaces = (step: number): number => {
        if (step >= 1) return 2;
        if (step >= 0.1) return 3;
        if (step >= 0.01) return 4;
        return 5;
    };
    
    const decimalPlaces = getDecimalPlaces(priceStep);
    const rightPadding = props.canvasWidth * 0.18;
    const textRightMargin = 8;
    
    return (
        <Group>
            {/* Сетка с ценами */}
            {visibleLabels.map((label, index) => {
                const priceText = label.price.toFixed(decimalPlaces);
                
                return (
                    <Group key={`price-${label.price}-${index}`}>
                        {/* Горизонтальная линия сетки */}
                        <Line
                            p1={{ x: 0, y: label.y }}
                            p2={{ x: props.canvasWidth - rightPadding - 5, y: label.y }}
                            color="#696969"
                            strokeWidth={0.3}
                            opacity={0.3}
                        />
                        
                        {/* Текст цены справа - выровнен по центру линии */}
                        <SkiaText
                            text={priceText}
                            font={font}
                            x={props.canvasWidth - rightPadding + textRightMargin}
                            y={label.y + fontSize / 3}
                            color="#9CA3AF"
                        />
                    </Group>
                );
            })}
            
            {/* Текущая цена закрытия последней свечи */}
            <Group>
                {/* Пунктирная линия текущей цены */}
                <Line
                    p1={{ x: 0, y: priceToY(lastCandle.close) }}
                    p2={{ x: props.canvasWidth - rightPadding - 5, y: priceToY(lastCandle.close) }}
                    color={isBearish ? props.colorBearishCandle : props.colorBullishCandle}
                    strokeWidth={1}
                    strokeCap="round"
                >
                    <DashPathEffect intervals={[8, 4]} />
                </Line>
                
                {/* Прямоугольник с текущей ценой */}
                <Rect
                    x={props.canvasWidth - rightPadding}
                    y={priceToY(lastCandle.close) - ITEM_HEIGHT / 2}
                    width={rightPadding - 10}
                    height={ITEM_HEIGHT}
                    color={isBearish ? props.colorBearishCandle : props.colorBullishCandle}
                
                />
                
                {/* Текст текущей цены - выровнен по центру прямоугольника */}
                <SkiaText
                    text={lastCandle.close.toFixed(decimalPlaces)}
                    font={font}
                    x={props.canvasWidth - rightPadding + textRightMargin}
                    y={priceToY(lastCandle.close) + fontSize / 3}
                    color="#0a0c10"
                />
            </Group>
        </Group>
    );
}
