import { CandleDataset } from "@/dto/dto";
import { Group, Rect } from "@shopify/react-native-skia";
import { SharedValue } from "react-native-reanimated";

export function Candles(props: {
    data: CandleDataset[]
    spacing: number
    canvasHeight: number;
    candleWidth: number;
    leftMargin: number;
    topPadding: number;
    bottomPadding: number;
    scaleY: SharedValue<number>
}) {
    
    const availableHeight = 380;
    
    const allPrices = props.data.flatMap(c => [c.high, c.low, c.open, c.close]);
    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);
    
    const priceRange = maxPrice - minPrice;
    const pricePadding = priceRange * 0.05;
    const paddedMin = minPrice - pricePadding;
    const paddedMax = maxPrice + pricePadding;
    const fullPriceRange = paddedMax - paddedMin;
    
    return props.data.map((candle: CandleDataset, index: number) => {
        const x = index * (props.candleWidth + props.spacing) + props.leftMargin;
        const scaleY = (price: number) => {
            const normalizedPrice = (price - paddedMin) / fullPriceRange;
            return props.topPadding + (1 - normalizedPrice) * availableHeight;
        };
    
        const highY = scaleY(candle.high);
        const lowY = scaleY(candle.low);
        const openY = scaleY(candle.open);
        const closeY = scaleY(candle.close);
      
        const bodyTop = Math.min(openY, closeY);
        const bodyBottom = Math.max(openY, closeY);
        const bodyHeight = Math.max(bodyBottom - bodyTop, 1);
        
        const color = candle.open > candle.close ? "#ef5350" : "#26a69a";
        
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
