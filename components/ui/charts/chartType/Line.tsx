import { Path } from "@shopify/react-native-skia";
import { CandleDataset } from "../../../../dto/dto";

export function LineChart(props: {
    data: CandleDataset[]
    canvasHeight: number;
    canvasWidth: number;
    color: string;
    strokeWidth?: number;
    valueKey?: keyof Pick<CandleDataset, 'open' | 'close' | 'high' | 'low'>;
}) {
    console.log('=== LineChart Debug ===');
    console.log('Data length:', props.data.length);
    console.log('Canvas size:', props.canvasWidth, 'x', props.canvasHeight);
    
    // Защита от пустых данных или нулевых размеров
    if (props.data.length === 0 || props.canvasWidth === 0 || props.canvasHeight === 0) {
        console.log('LineChart: No data or zero size');
        return null;
    }

    // Вычисляем min/max цены
    const allPrices = props.data.flatMap(d => [d.high, d.low, d.open, d.close]);
    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);
    const priceRange = maxPrice - minPrice;
    const padding = priceRange * 0.1;
    
    const minPriceWithPadding = minPrice - padding;
    const maxPriceWithPadding = maxPrice + padding;
    const totalPriceRange = maxPriceWithPadding - minPriceWithPadding;

    console.log('Price range:', minPrice, '-', maxPrice);
    console.log('Price with padding:', minPriceWithPadding, '-', maxPriceWithPadding);

    const valueKey = props.valueKey || 'close';
    const strokeWidth = props.strokeWidth || 2;

    // Функция преобразования цены в Y координату
    const priceToY = (price: number): number => {
        return props.canvasHeight - ((price - minPriceWithPadding) / totalPriceRange) * props.canvasHeight;
    };

    // Строим путь
    const buildPath = (): string => {
        if (props.data.length === 0) return '';
        
        const spacing = props.canvasWidth / (props.data.length - 1);
        console.log('Spacing between points:', spacing);
        
        let path = `M 0 ${priceToY(props.data[0][valueKey])}`;
        console.log('First point:', `M 0 ${priceToY(props.data[0][valueKey])}`);
        
        for (let i = 1; i < props.data.length; i++) {
            const x = i * spacing;
            const y = priceToY(props.data[i][valueKey]);
            path += ` L ${x} ${y}`;
            if (i < 5) {
                console.log(`Point ${i}: L ${x} ${y}`);
            }
        }
        
        console.log('Final path length:', path.length);
        console.log('First 200 chars of path:', path.substring(0, 200));
        return path;
    };

    const path = buildPath();
    
    if (!path) {
        console.log('LineChart: No path generated');
        return null;
    }

    // Проверяем координаты первой и последней точки
    const firstPrice = props.data[0][valueKey];
    const lastPrice = props.data[props.data.length - 1][valueKey];
    console.log('First price:', firstPrice, '-> Y:', priceToY(firstPrice));
    console.log('Last price:', lastPrice, '-> Y:', priceToY(lastPrice));

    // Рисуем только линию
    return (
        <Path
            path={path}
            color={props.color}
            strokeWidth={strokeWidth}
            style="stroke"
        />
    );
}
