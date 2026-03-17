import { CandleDataset } from "@/dto/dto";
import {
    Group,
    Line,
    Text,
    useFont
} from "@shopify/react-native-skia";
import React, { useMemo } from "react";
import { SharedValue, useDerivedValue, useSharedValue } from "react-native-reanimated";

export function DatesBar(props: {
    data: CandleDataset[];
    canvasWidth: number;
    canvasHeight: number;
    candleWidth: number;
    spacing: number;
    leftMargin: number;
    cameraX: SharedValue<number>;
    scale: SharedValue<number>;
    chartHeight: number;
    bottomPadding: number;
}) {
    const font = useFont(require('@/assets/fonts/Eitai.otf'), 10);

    const currentStep = useSharedValue<number>(3);

    const ITEM_WIDTH = props.candleWidth + props.spacing;

    
    
    const dates = useMemo(() => {
        return props.data.map(item => new Date(item.time));
    }, [props.data]);
    
    
    const TEXT_Y = 390;
    
    useDerivedValue(() => {
        'worklet';
        console.log(currentStep.value)
        if (props.scale.value < 0.5) {
            currentStep.value = 10;
        } else if (props.scale.value < 0.8) {
            currentStep.value = 5;
        } else if (props.scale.value < 1.2) {
            currentStep.value = 3;
        } else {
            currentStep.value = 1;
        }
    }, []);
    
    const formatDate = (date: Date): string => {
        'worklet';
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
    };
    
    if (!font) return null;
    
    return (
        <Group>
            {dates.map((_, i) => {
                if (i % currentStep.value !== 0) return null;
                
                const x: number = i * ITEM_WIDTH + props.leftMargin + props.candleWidth / 2 * currentStep.value;

                return (
                    <Line
                        transform={[{ scale: props.scale.value }]}
                        key={`grid-${i}`}
                        p1={{ x: x - 10, y: 0 }}
                        p2={{ x: x - 10, y: props.chartHeight - props.bottomPadding }}
                        color="#AAA"
                        strokeWidth={0.5}
                        opacity={0.1}
                        
                    />
                );
            })}

            {dates.map((date, i) => {
                if (i % currentStep.value !== 0) return null
                if (i % currentStep.value === 0){
                    const x = (i * ITEM_WIDTH + props.leftMargin + props.candleWidth / 2);
                    const displayDate = formatDate(date);
                    const textWidth = displayDate.length * 6;
                    
                    return (
                        <Text
                            transform={[{ scale: props.scale.value }]}
                            key={`date-${i}`}
                            x={x - textWidth / 2}
                            y={TEXT_Y}
                            text={displayDate}
                            font={font}
                            color="#AAA"
                            origin={{ x: 0, y: 0 }}
                        />
                    );
                }
            })}
        </Group>
    );
}
