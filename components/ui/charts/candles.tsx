import { CandleDataset } from "@/dto/dto";
import { Group, Line, Rect } from "@shopify/react-native-skia";

type OHLC = {
    open: number
    high: number
    low: number
    close: number
}


export class CandlesticBuilder {
    public candleWidth: number;
    public spacingBetweenCandles: number;
    public canvasHeight: number;
    public canvasWidth: number;
    public сoefficient: number;

    constructor(
        candleWidth: number,
        spacingBetweenCandles: number,
        canvasHeight: number,
        canvasWidth: number,
        сoefficient: number,
    ) {
        this.candleWidth = candleWidth;
        this.spacingBetweenCandles = spacingBetweenCandles;
        this.canvasHeight = canvasHeight;
        this.canvasWidth = candleWidth;
        this.сoefficient = сoefficient;
    }
    
    public abscissa(index: number, isShadow:boolean): number {
        if (isShadow === false) {   
            return index * this.candleWidth + this.spacingBetweenCandles;
        };
        return index * this.candleWidth + this.spacingBetweenCandles - this.candleWidth / 2;
    };
    
    public candleBody(open: number, close: number): {y: number, height: number, isBullish: boolean} {
        return {
            y: open > close ? open: close,
            height: open > close ? (open-close) * this.сoefficient : (close-open) * this.сoefficient,
            isBullish: open > close ? true : false
        };
    };
    
    public candleShadow(high: number, low: number): {y1: number, y2: number} {
        return {y1: high * this.сoefficient , y2: low * this.сoefficient };
    };
};

type Candle = {
    bodyX: number
    bodyY: number
    bodyHeight: number
    shadowX: number
    shadowY1: number
    shadowY2: number
    color: string
}

export function Candles(props: {
    data: CandleDataset[]
    spacingBetweenCandles: number
    candleWidth: number;
    canvasHeight: number;
    сoefficient: number 
    canvasWidht: number;
    colorBullishCandle: string;
    colorBearishCandle: string;
}) {

    const candlesticBuilder = new CandlesticBuilder(props.candleWidth, props.spacingBetweenCandles, props.canvasHeight, props.canvasWidht, 3.5)

    const ohlc: OHLC[] = []

    for (let i: number = 0; i < props.data.length; i++) {
        const data = props.data[i];
        ohlc.push({open: data.open, high: data.high, low: data.low, close: data.close});
    }

    const candle: Candle[] = []

    for (let i = 0; i < props.data.length; i++) {
        const {y, height, isBullish} = candlesticBuilder.candleBody(ohlc[i].open, ohlc[i].close);
        const {y1, y2} = candlesticBuilder.candleShadow(ohlc[i].high, ohlc[i].low);
        candle.push({
            bodyX: candlesticBuilder.abscissa(i, false),
            bodyY: y,
            bodyHeight: height,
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
                        {/* тень свечи */}
                        <Line 
                            p1={{ x: c.shadowX, y: c.shadowY1 }} 
                            p2={{ x: c.shadowX, y: c.shadowY2 }}
                            color={c.color}
                            strokeWidth={1}
                            style="stroke"
                        />

                        {/* тело свечи */}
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
