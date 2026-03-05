import { Group, Text as SkiaText, useFont } from "@shopify/react-native-skia";
import { SharedValue } from "react-native-reanimated";
import { CandleDataset } from "./candlesChart";

export function PriceBar(props: {
    data: CandleDataset[],
    canvasHeight: number;
    leftMargin: number;
    chartHeight: number;
    topPadding: number;
    bottomPadding: number;
    cameraY: SharedValue<number>
}) {
    const font = useFont(require('@/assets/fonts/Eitai.otf'), 10);

    const allPrices = props.data.flatMap(c => [c.high, c.low, c.open, c.close]);
    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);
    const priceRange = maxPrice - minPrice || 1;
    
    // Количество ценовых меток (соответствует количеству горизонтальных линий)
    const numberOfLabels = Math.min(10, props.data.length);
    const step = props.data.length > 1 ? props.chartHeight / (numberOfLabels - 1) : 0;
    
    return (
        <Group>
            {Array.from({ length: numberOfLabels }).map((_, i) => {
                const y = i * step + props.topPadding;

                const price = maxPrice - (i / (numberOfLabels - 1)) * priceRange;
                
                const formattedPrice = price.toFixed(2);
                
                return (
                    <SkiaText
                        key={`price-${i}`}
                        x={280}
                        y={y}
                        text={formattedPrice}
                        color="#AAAAAA"
                        font={font}
                    />
                );
            })}
        </Group>
    );
}
