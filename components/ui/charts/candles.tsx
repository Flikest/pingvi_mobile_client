import { Group, Rect } from "@shopify/react-native-skia";
import { CandleDataset } from "./candlesChart";

export function Candles(props: {
    data: CandleDataset[]
    spacing: number
    canvasHeight: number;
    candleWidth: number;
    leftMargin: number;
    topPadding: number;
    bottomPadding: number;
}) {
    
    const availableHeight = props.canvasHeight - props.topPadding - props.bottomPadding;
    
    const allPrices = props.data.flatMap(c => [c.high, c.low, c.open, c.close]);
    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);
    
    // Добавляем небольшой отступ к диапазону цен (5% сверху и снизу как в TradingView)
    const priceRange = maxPrice - minPrice;
    const pricePadding = priceRange * 0.05;
    const paddedMin = minPrice - pricePadding;
    const paddedMax = maxPrice + pricePadding;
    const fullPriceRange = paddedMax - paddedMin;
    
    return props.data.map((candle: CandleDataset, index: number) => {
        const x = index * (props.candleWidth + props.spacing) + props.leftMargin;
        
        // Масштабируем цену в координаты Y
        const scaleY = (price: number) => {
            // Нормализуем цену от 0 до 1 в пределах paddedMin-paddedMax
            const normalizedPrice = (price - paddedMin) / fullPriceRange;
            // Инвертируем и применяем доступную высоту + отступ сверху
            return props.topPadding + (1 - normalizedPrice) * availableHeight;
        };
    
        const highY = scaleY(candle.high);
        const lowY = scaleY(candle.low);
        const openY = scaleY(candle.open);
        const closeY = scaleY(candle.close);
      
        const bodyTop = Math.min(openY, closeY);
        const bodyBottom = Math.max(openY, closeY);
        const bodyHeight = Math.max(bodyBottom - bodyTop, 1);
        const isBearish = candle.open > candle.close;
        
        // Цвета как в TradingView
        const color = isBearish ? "#ef5350" : "#26a69a";
        
        // Тень свечи (wick)
        const wickX = x + props.candleWidth / 2;
        const wickWidth = 1.5;
        
        return (
            <Group key={index}>
                {/* Верхняя тень */}
                <Rect
                    x={wickX - wickWidth / 2}
                    y={highY}
                    width={wickWidth}
                    height={Math.max(bodyTop - highY, 1)}
                    color={color}
                />
                {/* Нижняя тень */}
                <Rect
                    x={wickX - wickWidth / 2}
                    y={bodyBottom}
                    width={wickWidth}
                    height={Math.max(lowY - bodyBottom, 1)}
                    color={color}
                />
                {/* Тело свечи */}
                <Rect
                    x={x}
                    y={bodyTop}
                    width={props.candleWidth}
                    height={bodyHeight}
                    color={color}
                />
            </Group>
        );
    });
}
