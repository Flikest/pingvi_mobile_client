import { Group, Line } from "@shopify/react-native-skia";
import { CandleDataset } from "../../../../dto/dto";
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

    constructor(
        barWidth: number,
        spacingBetweenBars: number,
        canvasHeight: number,
        canvasWidth: number,
        coefficient: number,
        minPrice: number,
        maxPrice: number,
    ) {
        this.barWidth = barWidth;
        this.spacingBetweenBars = spacingBetweenBars;
        this.canvasHeight = canvasHeight;
        this.canvasWidth = canvasWidth;
        this.coefficient = coefficient;
        this.priceTransform = new PriceCoordinateTransform(minPrice, maxPrice, canvasHeight);
    }
    
    private priceToY(price: number): number {
        return this.priceTransform.priceToY(price);
    }
    
    public abscissa(index: number): number {
        return index * (this.barWidth + this.spacingBetweenBars) + this.barWidth / 2;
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
    tickWidth?: number; // Добавляем возможность настройки ширины засечек
}) {
    const allPrices = props.data.flatMap(d => [d.high, d.low]);
    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);

    const barsBuilder = new BarsBuilder(
        props.barWidth, 
        props.spacingBetweenBars, 
        props.canvasHeight, 
        props.canvasWidth,
        1,
        minPrice,
        maxPrice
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
            x: barsBuilder.abscissa(i),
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
