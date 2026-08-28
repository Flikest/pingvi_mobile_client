import { Group, Line, Rect } from "@shopify/react-native-skia";
import { CandleDataset } from "../../../../dto/dto";
import { timeToBarX } from "../chartLayout";
import { PriceCoordinateTransform } from "../priceCoordinateTransform";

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
    private priceTransform: PriceCoordinateTransform;
    private timeOrigin: number;
    private barInterval: number;
    private barStep: number;

    constructor(
        candleWidth: number,
        spacingBetweenCandles: number,
        canvasHeight: number,
        canvasWidth: number,
        coefficient: number,
        minPrice: number,
        maxPrice: number,
        timeOrigin: number,
        barInterval: number,
    ) {
        this.candleWidth = candleWidth;
        this.spacingBetweenCandles = spacingBetweenCandles;
        this.canvasHeight = canvasHeight;
        this.canvasWidth = canvasWidth;
        this.coefficient = coefficient;
        this.timeOrigin = timeOrigin;
        this.barInterval = barInterval;
        this.barStep = candleWidth + spacingBetweenCandles;
        this.priceTransform = new PriceCoordinateTransform(minPrice, maxPrice, canvasHeight);
    }
    
    private priceToY(price: number): number {
        return this.priceTransform.priceToY(price);
    }
    
    public abscissa(time: number, isShadow: boolean): number {
        const x = timeToBarX(time, this.timeOrigin, this.barInterval, this.barStep);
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
    timeOrigin: number;
    barInterval: number;
    priceMin: number;
    priceMax: number;
}) {
    const candlesticBuilder = new CandlesticBuilder(
        props.candleWidth, 
        props.spacingBetweenCandles, 
        props.canvasHeight, 
        props.canvasWidth,
        1,
        props.priceMin,
        props.priceMax,
        props.timeOrigin,
        props.barInterval,
    );

    const candle: Candle[] = [];

    for (let i = 0; i < props.data.length; i++) {
        const data = props.data[i];
        const {y, height, isBullish} = candlesticBuilder.candleBody(data.open, data.close);
        const {y1, y2} = candlesticBuilder.candleShadow(data.high, data.low);
        
        candle.push({
            bodyX: candlesticBuilder.abscissa(data.time, false),
            bodyY: y,
            bodyHeight: Math.max(height, 1),
            shadowX: candlesticBuilder.abscissa(data.time, true),
            shadowY1: y1,
            shadowY2: y2,
            color: isBullish ? props.colorBullishCandle : props.colorBearishCandle
        });
    }

    return (
        <>
            {candle.map((c: Candle, index: number) => {
                return (
                    <Group key={`candle-${props.data[index].time}-${index}`}>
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
