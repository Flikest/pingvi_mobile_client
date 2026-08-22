import { Group, Line, Rect } from "@shopify/react-native-skia";
import { CandleDataset } from "../../../../dto/dto";
import { PriceCoordinateTransform } from "../priceCoordinateTransform";

type HollowCandle = {
    bodyX: number;
    bodyY: number;
    bodyHeight: number;
    bodyWidth: number;
    shadowX: number;
    shadowY1: number;
    shadowY2: number;
    color: string;
    isBullish: boolean;
}

export class HollowCandlesBuilder {
    public candleWidth: number;
    public spacingBetweenCandles: number;
    public canvasHeight: number;
    public canvasWidth: number;
    public coefficient: number;
    private priceTransform: PriceCoordinateTransform;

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
        this.priceTransform = new PriceCoordinateTransform(minPrice, maxPrice, canvasHeight);
    }
    
    private priceToY(price: number): number {
        return this.priceTransform.priceToY(price);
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
            height: Math.max(Math.abs(yClose - yOpen), 1),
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

export function HollowCandles(props: {
    data: CandleDataset[]
    spacingBetweenCandles: number
    candleWidth: number;
    canvasHeight: number;
    canvasWidth: number;
    colorBullishCandle: string;
    colorBearishCandle: string;
}) {
    const allPrices = props.data.flatMap(d => [d.high, d.low]);
    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);

    const candlesBuilder = new HollowCandlesBuilder(
        props.candleWidth, 
        props.spacingBetweenCandles, 
        props.canvasHeight, 
        props.canvasWidth,
        1,
        minPrice,
        maxPrice
    );

    const hollowCandles: HollowCandle[] = [];

    for (let i = 0; i < props.data.length; i++) {
        const data = props.data[i];
        const { y, height, isBullish } = candlesBuilder.candleBody(data.open, data.close);
        const { y1, y2 } = candlesBuilder.candleShadow(data.high, data.low);
        
        hollowCandles.push({
            bodyX: candlesBuilder.abscissa(i, false),
            bodyY: y,
            bodyHeight: height,
            bodyWidth: props.candleWidth,
            shadowX: candlesBuilder.abscissa(i, true),
            shadowY1: y1,
            shadowY2: y2,
            color: isBullish ? props.colorBullishCandle : props.colorBearishCandle,
            isBullish: isBullish
        });
    }

    return (
        <>
            {hollowCandles.map((candle: HollowCandle, index: number) => {
                return (
                    <Group key={`hollow-candle-${index}`}>
                        {/* Тень свечи */}
                        <Line 
                            p1={{ x: candle.shadowX, y: candle.shadowY1 }} 
                            p2={{ x: candle.shadowX, y: candle.shadowY2 }}
                            color={candle.color}
                            strokeWidth={1}
                        />

                        {/* Тело свечи */}
                        {candle.isBullish ? (
                            // Бычья свеча - пустая (только контур)
                            <Rect
                                x={candle.bodyX} 
                                y={candle.bodyY} 
                                height={candle.bodyHeight}
                                width={candle.bodyWidth}
                                color={candle.color}
                                strokeWidth={1}
                                style="stroke"
                            />
                        ) : (
                            // Медвежья свеча - залитая
                            <Rect
                                x={candle.bodyX} 
                                y={candle.bodyY} 
                                height={candle.bodyHeight}
                                width={candle.bodyWidth} 
                                color={candle.color} 
                            />
                        )}
                    </Group>
                );
            })}
        </>
    )
}
