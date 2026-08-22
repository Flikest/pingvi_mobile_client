import { Circle, Group, Path } from "@shopify/react-native-skia";
import { CandleDataset } from "../../../../dto/dto";
import { PriceCoordinateTransform } from "../priceCoordinateTransform";

type Point = {
    x: number;
    y: number;
    price: number;
}

export class StepChartBuilder {
    public canvasHeight: number;
    public canvasWidth: number;
    private priceTransform: PriceCoordinateTransform;

    constructor(
        canvasHeight: number,
        canvasWidth: number,
        minPrice: number,
        maxPrice: number,
    ) {
        this.canvasHeight = canvasHeight;
        this.canvasWidth = canvasWidth;
        this.priceTransform = new PriceCoordinateTransform(minPrice, maxPrice, canvasHeight);
    }
    
    private priceToY(price: number): number {
        return this.priceTransform.priceToY(price);
    }
    
    public buildStepPath(data: CandleDataset[], valueKey: keyof Pick<CandleDataset, 'open' | 'close' | 'high' | 'low'>): string {
        if (data.length === 0) return '';
        
        const spacing = this.canvasWidth / (data.length - 1);
        
        let path = `M 0 ${this.priceToY(data[0][valueKey])}`;
        
        for (let i = 1; i < data.length; i++) {
            const x = i * spacing;
            const y = this.priceToY(data[i][valueKey]);
            const prevX = (i - 1) * spacing;
            
            // Сначала горизонтальная линия от предыдущей точки до текущей позиции по X
            path += ` L ${x} ${this.priceToY(data[i-1][valueKey])}`;
            // Затем вертикальная линия до текущей цены
            path += ` L ${x} ${y}`;
        }
        
        return path;
    }

    public getPoints(data: CandleDataset[], valueKey: keyof Pick<CandleDataset, 'open' | 'close' | 'high' | 'low'>): Point[] {
        if (data.length === 0) return [];
        
        const spacing = this.canvasWidth / (data.length - 1);
        const points: Point[] = [];
        
        for (let i = 0; i < data.length; i++) {
            points.push({
                x: i * spacing,
                y: this.priceToY(data[i][valueKey]),
                price: data[i][valueKey]
            });
        }
        
        return points;
    }
}

export function StepChart(props: {
    data: CandleDataset[]
    canvasHeight: number;
    canvasWidth: number;
    color: string;
    strokeWidth?: number;
    dotRadius?: number;
    dotColor?: string;
    valueKey?: keyof Pick<CandleDataset, 'open' | 'close' | 'high' | 'low'>;
    showDots?: boolean;
    stepType?: 'default' | 'midpoint';
}) {
    // Защита от пустых данных или нулевых размеров
    if (props.data.length === 0 || props.canvasWidth === 0 || props.canvasHeight === 0) {
        return null;
    }

    const allPrices = props.data.flatMap(d => [d.high, d.low]);
    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);

    const stepBuilder = new StepChartBuilder(
        props.canvasHeight,
        props.canvasWidth,
        minPrice,
        maxPrice
    );

    const valueKey = props.valueKey || 'close';
    const strokeWidth = props.strokeWidth || 2;
    const dotRadius = props.dotRadius || 4;
    const dotColor = props.dotColor || props.color;
    const showDots = props.showDots ?? true;
    
    const path = stepBuilder.buildStepPath(props.data, valueKey);
    const points = stepBuilder.getPoints(props.data, valueKey);

    if (!path || points.length === 0) {
        return null;
    }

    return (
        <Group>
            {/* Ступенчатая линия */}
            <Path
                path={path}
                color={props.color}
                strokeWidth={strokeWidth}
                style="stroke"
            />
            
            {/* Точки */}
            {showDots && points.map((point, index) => (
                <Circle
                    key={`step-dot-${index}`}
                    cx={point.x}
                    cy={point.y}
                    r={dotRadius}
                    color={dotColor}
                />
            ))}
        </Group>
    );
}
