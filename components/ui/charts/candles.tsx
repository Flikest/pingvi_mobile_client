import { CandleDataset } from "@/dto/dto";
import { Group, Line, Rect } from "@shopify/react-native-skia";

type OHLC = {
    open: number
    high: number
    low: number
    close: number
}

type Candle = {
    bodyX: number
    bodyY: number
    bodyHeight: number
    shadowX: number
    shadowY1: number
    shadowY2: number
    color: string
}

export class CandlesticBuilder {
    public candleWidth: number;
    public spacingBetweenCandles: number;
    public canvasHeight: number;
    public canvasWidth: number;
    public coefficient: number;
    public minPrice: number;
    public maxPrice: number;

    constructor(
        candleWidth: number,
        spacingBetweenCandles: number,
        canvasHeight: number,
        canvasWidth: number,
        coefficient: number,
        minPrice: number,
        maxPrice: number,
    ) {
        this.candleWidth = candleWidth;
        this.spacingBetweenCandles = spacingBetweenCandles;
        this.canvasHeight = canvasHeight;
        this.canvasWidth = canvasWidth;
        this.coefficient = coefficient;
        this.minPrice = minPrice;
        this.maxPrice = maxPrice;
    }
    
    private priceToY(price: number): number {
        const priceRange = this.maxPrice - this.minPrice;
        const relativePrice = (price - this.minPrice) / priceRange;
        return this.canvasHeight * (1 - relativePrice);
    }
    
    public abscissa(index: number, isShadow: boolean): number {
        const x = index * (this.candleWidth + this.spacingBetweenCandles);
        if (isShadow) {
            return x + this.candleWidth / 2;
        }
        return x;
    };
    
    public candleBody(open: number, close: number): {
        y: number, 
        height: number, 
        isBullish: boolean
    } {
        const yOpen = this.priceToY(open);
        const yClose = this.priceToY(close);
        
        return {
            y: Math.min(yOpen, yClose),
            height: Math.abs(yClose - yOpen),
            isBullish: close > open
        };
    };
    
    public candleShadow(high: number, low: number): {
        y1: number, 
        y2: number
    } {
        return {
            y1: this.priceToY(high),
            y2: this.priceToY(low)
        };
    };
}

export function Candles(props: {
    data: CandleDataset[]
    spacingBetweenCandles: number
    candleWidth: number;
    canvasHeight: number;
    canvasWidth: number;
    colorBullishCandle: string;
    colorBearishCandle: string;
}) {
    // Находим min/max цены для масштабирования
    const allPrices = props.data.flatMap(d => [d.high, d.low]);
    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);
    const priceRange = maxPrice - minPrice;
    
    // Добавляем небольшой отступ сверху и снизу (10%)
    const padding = priceRange * 0.1;
    const adjustedMinPrice = minPrice - padding;
    const adjustedMaxPrice = maxPrice + padding;

    const candlesticBuilder = new CandlesticBuilder(
        props.candleWidth, 
        props.spacingBetweenCandles, 
        props.canvasHeight, 
        props.canvasWidth,
        1, // coefficient больше не нужен, используем priceToY
        adjustedMinPrice,
        adjustedMaxPrice
    );

    const candle: Candle[] = [];

    for (let i = 0; i < props.data.length; i++) {
        const data = props.data[i];
        const {y, height, isBullish} = candlesticBuilder.candleBody(data.open, data.close);
        const {y1, y2} = candlesticBuilder.candleShadow(data.high, data.low);
        
        candle.push({
            bodyX: candlesticBuilder.abscissa(i, false),
            bodyY: y,
            bodyHeight: Math.max(height, 1), // Минимальная высота 1px
            shadowX: candlesticBuilder.abscissa(i, true),
            shadowY1: y1,
            shadowY2: y2,
            color: isBullish ? props.colorBullishCandle : props.colorBearishCandle
        });
    }

    return (
        <>
            {candle.map((c: Candle, index: number) => {
                return (
                    <Group key={`candle-${index}`}>
                        {/* Тень свечи */}
                        <Line 
                            p1={{ x: c.shadowX, y: c.shadowY1 }} 
                            p2={{ x: c.shadowX, y: c.shadowY2 }}
                            color={c.color}
                            strokeWidth={1}
                        />

                        {/* Тело свечи */}
                        <Rect
                            x={c.bodyX} 
                            y={c.bodyY} 
                            height={c.bodyHeight}
                            width={props.candleWidth} 
                            color={c.color} 
                        />
                    </Group>
                );
            })}
        </>
    )
}
