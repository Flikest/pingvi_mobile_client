import { Group, Rect } from "@shopify/react-native-skia";
import { CandleDataset } from "../../../../dto/dto";

type Bar = {
    x: number;
    y: number;
    height: number;
    width: number;
    color: string;
}

export class PriceCoordinateTransform {
    private minValue: number;
    private maxValue: number;
    private canvasHeight: number;

    constructor(minValue: number, maxValue: number, canvasHeight: number) {
        this.minValue = minValue;
        this.maxValue = maxValue;
        this.canvasHeight = canvasHeight;
    }

    public priceToY(price: number): number {
        const range = this.maxValue - this.minValue;
        if (range === 0) return this.canvasHeight / 2;
        return this.canvasHeight - ((price - this.minValue) / range) * this.canvasHeight;
    }
}

export function Bars(props: {
    data: CandleDataset[];
    spacingBetweenBars: number;
    barWidth: number;
    canvasHeight: number;
    canvasWidth: number;
    colorBullish: string;
    colorBearish: string;
    showRealBody?: boolean; // true - показывать только тело (open-close), false - показывать полный бар
}) {
    // Находим глобальные min/max для правильного масштабирования
    const allPrices = props.data.flatMap(c => [c.high, c.low]);
    const globalMin = Math.min(...allPrices);
    const globalMax = Math.max(...allPrices);
    const padding = (globalMax - globalMin) * 0.1;

    const priceTransform = new PriceCoordinateTransform(
        globalMin - padding, 
        globalMax + padding, 
        props.canvasHeight
    );

    const bars: Bar[] = [];

    for (let i = 0; i < props.data.length; i++) {
        const candle = props.data[i];
        const isBullish = candle.close >= candle.open;
        const color = isBullish ? props.colorBullish : props.colorBearish;
        
        const x = i * (props.barWidth + props.spacingBetweenBars);
        const centerX = x + props.barWidth / 2;

        // Преобразуем цены в координаты Y
        const openY = priceTransform.priceToY(candle.open);
        const closeY = priceTransform.priceToY(candle.close);
        const highY = priceTransform.priceToY(candle.high);
        const lowY = priceTransform.priceToY(candle.low);

        // Верхняя и нижняя точки тела (open-close)
        const bodyTopY = Math.min(openY, closeY);
        const bodyBottomY = Math.max(openY, closeY);
        const bodyHeight = Math.abs(closeY - openY);

        if (props.showRealBody) {
            // Только тело (как в TradingView при включенной опции "Show real body")
            bars.push({
                x: x,
                y: bodyTopY,
                height: Math.max(bodyHeight, 1),
                width: props.barWidth,
                color: color
            });
        } else {
            // Полный бар с фитилями (как в TradingView по умолчанию)
            // Рисуем тело
            if (bodyHeight > 0) {
                bars.push({
                    x: x,
                    y: bodyTopY,
                    height: Math.max(bodyHeight, 1),
                    width: props.barWidth,
                    color: color
                });
            }

            // Рисуем верхний фитиль (high - верх тела)
            if (highY < bodyTopY) {
                const wickHeight = bodyTopY - highY;
                bars.push({
                    x: centerX - 0.5,
                    y: highY,
                    height: wickHeight,
                    width: 1,
                    color: color
                });
            }

            // Рисуем нижний фитиль (низ тела - low)
            if (lowY > bodyBottomY) {
                const wickHeight = lowY - bodyBottomY;
                bars.push({
                    x: centerX - 0.5,
                    y: bodyBottomY,
                    height: wickHeight,
                    width: 1,
                    color: color
                });
            }
        }
    }

    return (
        <>
            {bars.map((bar: Bar, index: number) => {
                return (
                    <Group key={`bar-${index}`}>
                        <Rect
                            x={bar.x} 
                            y={bar.y} 
                            height={bar.height}
                            width={bar.width} 
                            color={bar.color} 
                        />
                    </Group>
                );
            })}
        </>
    );
}
