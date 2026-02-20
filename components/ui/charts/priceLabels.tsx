import { Text as SkiaText } from "@shopify/react-native-skia";
import { CandleDataset } from "./skiaCandle";


export function PriceLabels(props: { 
    data: CandleDataset[],
    canvasHeight: number,
    leftMargin: number,
}) {
    const allPrices = props.data.flatMap(c => [c.high, c.low, c.open, c.close]);
    const minPrice = Math.min(...allPrices);
    const maxPrice = Math.max(...allPrices);
    const priceRange = maxPrice - minPrice || 1;
    const chartHeight = 350;
    
    // Количество ценовых меток (соответствует количеству горизонтальных линий)
    const numberOfLabels = Math.min(10, props.data.length);
    const step = props.data.length > 1 ? chartHeight / (numberOfLabels - 1) : 0;
    
    return (
        <>
            {Array.from({ length: numberOfLabels }).map((_, i) => {
                // Рассчитываем позицию Y для метки
                const y = i * step + 20;
                
                // Конвертируем позицию Y в цену
                const price = maxPrice - (i / (numberOfLabels - 1)) * priceRange;
                
                // Форматируем цену (2 знака после запятой для большинства случаев)
                const formattedPrice = price.toFixed(2);
                
                return (
                    <SkiaText
                        key={`price-${i}`}
                        x={props.leftMargin - 50}
                        y={y}
                        text={formattedPrice}
                        color="#AAAAAA" font={null}                    />
                );
            })}
        </>
    );
}
