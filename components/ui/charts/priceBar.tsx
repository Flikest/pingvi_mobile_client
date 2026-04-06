import { Group, Line, Text as SkiaText, useFont } from "@shopify/react-native-skia";
import { FlatList } from "react-native";
import { SharedValue, useDerivedValue } from "react-native-reanimated";

export function PriceBar(props: {
    data: number[],
    scaleY: SharedValue<number>,
    translateY: SharedValue<number>,
    canvasHeight: number
    canvasWidth: number
}) {
    const padding = 10
    const fontSize = 10
    const ITEM_HEIGHT = padding + fontSize;
    const font = useFont(require('@/assets/fonts/Eitai.otf'), fontSize);

    const priceRightPadding = fontSize+Math.max(...props.data)

    
    const visiblePrices = useDerivedValue(() => {
        "worklet"
        
        const priceRange = Math.max(...props.data) - Math.min(...props.data)

        const currentItemHeight = Math.ceil(props.canvasHeight / ITEM_HEIGHT * props.scaleY.value);
        
        const visibleCount = Math.ceil(props.canvasHeight / currentItemHeight) + 2;
        
        const startIndex = Math.floor(-props.translateY.value / currentItemHeight);
        
        const visible = [{price: 0, y: startIndex * currentItemHeight + props.translateY.value, index: startIndex}];
        
        for (let i = 1; i < visibleCount; i++) {
            const index = startIndex + i;
            
            if (index >= 0 && index < props.data.length) {
                visible.push({
                    price: priceRange*index,
                    y: index * currentItemHeight + props.translateY.value,
                    index: index
                });

                visible.unshift({
                    price: -priceRange*index,
                    y: index * currentItemHeight + props.translateY.value,
                    index: index
                })
            }
        }

        console.log(props.canvasWidth)
        return visible;
    }, [props.translateY.value, props.scaleY.value, props.data]);

    const transformScaleY = useDerivedValue(() => [
        {scaleY: props.scaleY.value}
    ])
    
    return (
        <Group transform={transformScaleY}>
            <FlatList 
                data={visiblePrices.value}
                keyExtractor={item => `price-key-${item.index}`}
                renderItem={({ item }) => (
                    <Group>
                        <SkiaText 
                            key={`visible-price-${item.index}`}
                            text={String(item.price.toFixed(2))} 
                            font={font} 
                            x={props.canvasWidth - priceRightPadding} 
                            y={-item.index * ITEM_HEIGHT + padding} 
                            color={"#fff"}/>
                        <Line
                            key={`visible-line-${item.index}`}
                            p1={{ x: 0, y: -item.index*ITEM_HEIGHT-fontSize/2 + padding }}
                            p2={{ x: props.canvasWidth - priceRightPadding, y: -item.index*ITEM_HEIGHT-fontSize/2 + padding }}
                            color="#696969"
                            style="fill"
                            strokeWidth={0.5}
                        />
                    </Group>
                )}
            />
        </Group>
    );
}
