import { Group, Line } from "@shopify/react-native-skia";
import { CandleDataset } from "../../../../dto/dto";
import { timeToBarX } from "../chartLayout";
import { PriceCoordinateTransform } from "../priceCoordinateTransform";

type Bar = {
    x: number;
    highY: number;
    lowY: number;
    openY: number;
    closeY: number;
    color: string;
}

export class BarsBuilder {
    public barWidth: number;
    public spacingBetweenBars: number;
    public canvasHeight: number;
    public canvasWidth: number;
    public coefficient: number;
    private priceTransform: PriceCoordinateTransform;
    private timeOrigin: number;
    private barInterval: number;
    private barStep: number;

    constructor(
        barWidth: number,
        spacingBetweenBars: number,
        canvasHeight: number,
        canvasWidth: number,
        coefficient: number,
        minPrice: number,
        maxPrice: number,
        timeOrigin: number,
        barInterval: number,
    ) {
        this.barWidth = barWidth;
        this.spacingBetweenBars = spacingBetweenBars;
        this.canvasHeight = canvasHeight;
        this.canvasWidth = canvasWidth;
        this.coefficient = coefficient;
        this.timeOrigin = timeOrigin;
        this.barInterval = barInterval;
        this.barStep = barWidth + spacingBetweenBars;
        this.priceTransform = new PriceCoordinateTransform(minPrice, maxPrice, canvasHeight);
    }
    
    private priceToY(price: number): number {
        return this.priceTransform.priceToY(price);
    }
    
    public abscissa(time: number): number {
        return timeToBarX(time, this.timeOrigin, this.barInterval, this.barStep) + this.barWidth / 2;
    };
    
    public barData(open: number, close: number, high: number, low: number): {
        highY: number,
        lowY: number,
        openY: number,
        closeY: number,
        isBullish: boolean
    } {
        return {
            highY: this.priceToY(high),
            lowY: this.priceToY(low),
            openY: this.priceToY(open),
            closeY: this.priceToY(close),
            isBullish: close > open
        };
    };
}

export function Bars(props: {
    data: CandleDataset[]
    spacingBetweenBars: number
    barWidth: number;
    canvasHeight: number;
    canvasWidth: number;
    colorBullishBar: string;
    colorBearishBar: string;
    tickWidth?: number;
    timeOrigin: number;
    barInterval: number;
    priceMin: number;
    priceMax: number;
}) {
    const barsBuilder = new BarsBuilder(
        props.barWidth, 
        props.spacingBetweenBars, 
        props.canvasHeight, 
        props.canvasWidth,
        1,
        props.priceMin,
        props.priceMax,
        props.timeOrigin,
        props.barInterval,
    );

    const bars: Bar[] = [];

    for (let i = 0; i < props.data.length; i++) {
        const data = props.data[i];
        const { highY, lowY, openY, closeY, isBullish } = barsBuilder.barData(
            data.open, 
            data.close, 
            data.high, 
            data.low
        );
        
        bars.push({
            x: barsBuilder.abscissa(data.time),
            highY: highY,
            lowY: lowY,
            openY: openY,
            closeY: closeY,
            color: isBullish ? props.colorBullishBar : props.colorBearishBar
        });
    }

    // Ширина засечек - теперь больше и настраиваемая
    const tickWidth = props.tickWidth || Math.max(props.barWidth * 0.6, 4);
    const halfTick = tickWidth / 2;

    return (
        <>
            {bars.map((bar: Bar, index: number) => {
                return (
                    <Group key={`bar-${index}`}>
                        {/* Вертикальная линия от high до low - делаем чуть толще */}
                        <Line 
                            p1={{ x: bar.x, y: bar.highY }} 
                            p2={{ x: bar.x, y: bar.lowY }}
                            color={bar.color}
                            strokeWidth={1.5}
                        />

                        {/* Левая засечка (open) - делаем толще */}
                        <Line 
                            p1={{ x: bar.x - halfTick*2-1, y: bar.openY }} 
                            p2={{ x: bar.x, y: bar.openY }}
                            color={bar.color}
                            strokeWidth={2}
                        />

                        {/* Правая засечка (close) - делаем толще */}
                        <Line 
                            p1={{ x: bar.x, y: bar.closeY }} 
                            p2={{ x: bar.x + halfTick*2-1, y: bar.closeY }}
                            color={bar.color}
                            strokeWidth={2}
                        />
                    </Group>
                );
            })}
        </>
    )
}
