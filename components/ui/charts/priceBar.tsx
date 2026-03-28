import { Group, Rect, Text as SkiaText, useFont } from "@shopify/react-native-skia";
import { Gesture } from "react-native-gesture-handler";
import { SharedValue, useDerivedValue, withDecay } from "react-native-reanimated";

export function PriceBar(props: {
    data: number[],
    scaleY: SharedValue<number>,
    translateY: SharedValue<number>,
    canvasHeight: number
    canvasWidth: number
}) {
    const ITEM_HEIGHT = 40;
    const font = useFont(require('@/assets/fonts/Eitai.otf'), 10);

    const availableHeight = 380

    const visiblePrices = useDerivedValue(() => {
        const currentItemHeight = ITEM_HEIGHT * props.scaleY.value;
        
        const visibleCount = Math.ceil(props.canvasHeight / currentItemHeight) + 2;
        
        const startIndex = Math.floor(-props.translateY.value / currentItemHeight);
        
        const visible = [];
        
        for (let i = 0; i < visibleCount; i++) {
            const index = startIndex + i;
            
            if (index >= 0 && index < props.data.length) {
                visible.push({
                    price: props.data[index],
                    y: index * currentItemHeight + props.translateY.value,
                    index: index
                });
            }
        }
        
        return visible;
    }, [props.translateY, props.scaleY, props.data]);
    
    const panGesture = Gesture.Pan()
        .onUpdate((event) => {
            props.translateY.value = props.translateY.value + event.translationY;
        })
        .onEnd((event) => {
            props.translateY.value = withDecay({
                velocity: event.velocityY,
                clamp: [
                    -(props.data.length - 1) * ITEM_HEIGHT * props.scaleY.value,
                    0
                ]
            });
        });
    
    const pinchGesture = Gesture.Pinch()
        .onUpdate((event) => {
            const newScale = props.scaleY.value * event.scale;
            props.scaleY.value = Math.min(Math.max(newScale, 0.5), 3);
            
            const center = props.canvasHeight / 2;
            const correction = (center - props.translateY.value) * (1 - event.scale);
            props.translateY.value = props.translateY.value + correction;
        });
    
    const composedGesture = Gesture.Simultaneous(panGesture, pinchGesture);
    
    return (
        <Group>
            <Rect x={270} y={0} width={50} height={400} color={"#14181f"}/>

            {visiblePrices.value.map((price) => <SkiaText key={`visible-price-${price.index}`} text={String(price.price)} font={font} x={270} y={price.index * 10} color={"#fff"}/>)}

        </Group>
    );
}
