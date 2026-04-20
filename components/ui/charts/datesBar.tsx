import { CandleDataset } from "@/dto/dto";
import {
    Group,
    Line,
    Text,
    useFont
} from "@shopify/react-native-skia";
import dayjs from "dayjs";
import React from "react";
import { useSharedValue } from "react-native-reanimated";

export function DatesBar(props: {
    data: CandleDataset[];
    canvasWidth: number;
    canvasHeight: number;
    candleWidth: number;
    spacing: number;
    chartHeight: number;
    bottomPadding: number;
    timeframe: string
}) {
    const fontSize = 10;

    const font = useFont(require('@/assets/fonts/Eitai.otf'), fontSize);

    const currentStep = useSharedValue<number>(6);

    const datesUnix = props.data.map(d => d.time);

    const visibleItems: { text: string; candleIndex: number }[] = [];

    let year = 0;
    let month = 0;
    let day = 0;
    let hour = 0;
    let minute = 0;
    
    for (let i = 0; i < datesUnix.length; i++) {
        const mDate = dayjs.unix(datesUnix[i]);
        const y = mDate.year();
        const m = mDate.month();
        const d = mDate.date();
        const h = mDate.hour();
        const min = mDate.minute();

        if (year !== y) {
            visibleItems.push({ text: String(y), candleIndex: i });
            year = y;
        }
        if (month !== m) {
            visibleItems.push({ text: dayjs().month(m).format("MMM"), candleIndex: i });
            month = m;
        }
        if (day !== d) {
            visibleItems.push({ text: String(d), candleIndex: i });
            day = d;
        }
        if (hour !== h) {
            visibleItems.push({ text: String(h), candleIndex: i });
            hour = h;
        }
        if (minute !== min) {
            visibleItems.push({ text: String(min), candleIndex: i });
            minute = min;
        }
    }

    const indexToPositionX = (index: number) => {
        return ((props.candleWidth + props.spacing) * index) + props.candleWidth/2
    }

    const prepareDateItems = () => {
        const items = []

        for (let i = 0; i < visibleItems.length; i++) {
            const item = visibleItems[i];
            const date = item.text;
            const textWidth = date.length * 6;
            const x = indexToPositionX(visibleItems[i].candleIndex);

            if (i % currentStep.value !== 0){
                continue;
            };

            items.push(
                <Group key={`group-${i}`}>
                <Text
                    x={x - textWidth / 2}
                    y={props.canvasHeight - fontSize}
                    text={date}
                    font={font}
                    color="#fff"
                />
                <Line
                    p1={{ x: x, y: 0 }}
                    p2={{ x: x, y: props.chartHeight - props.bottomPadding }}
                    color="#fff"
                    strokeWidth={0.5}
                    opacity={0.5}
                />
            </Group>
            );
        };

        return items
    }
    
    if (!font) return null;
    
    return (
        <Group>
            {prepareDateItems()}
        </Group>
    )
}
