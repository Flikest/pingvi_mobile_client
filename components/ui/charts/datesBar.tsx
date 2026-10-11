import {
    Group,
    Line,
    Text,
} from "@shopify/react-native-skia";
import dayjs from "dayjs";
import React, { useCallback, useMemo, useState } from "react";
import { runOnJS, SharedValue, useAnimatedReaction } from "react-native-reanimated";
import { CandleDataset } from "../../../dto/dto";
import { timeToBarX } from "./chartLayout";
import { useChartFont } from "./useChartFont";

const getTimeFormat = (timeframe: string): string => {
    switch(timeframe) {
        case "1s": case "5s": case "10s": case "15s": case "30s": case "45s":
            return "HH:mm:ss";
        case "1m": case "2m": case "3m": case "5m": case "10m": case "15m": 
        case "30m": case "45m":
            return "HH:mm";
        case "1h": case "2h": case "3h": case "4h":
            return "HH:00";
        case "1D": case "1W":
            return "DD MMM";
        case "1M": case "3M": case "6M": case "12M":
            return "MMM YYYY";
        default:
            return "DD MMM";
    }
};

type FormatTier = "major" | "minor";

const getDateTier = (timestamp: number, timeframe: string): FormatTier => {
    const date = dayjs(timestamp);
    
    if (!date.isValid()) return "minor";
    
    const hour = date.hour();
    const minute = date.minute();
    const second = date.second();

    if (timeframe === "1s" || timeframe === "5s" || timeframe === "10s" || 
        timeframe === "15s" || timeframe === "30s" || timeframe === "45s") {
        if (second % 15 === 0) return "major";
        return "minor";
    }

    if (timeframe === "1m" || timeframe === "2m" || timeframe === "3m" || 
        timeframe === "5m" || timeframe === "10m" || timeframe === "15m" || 
        timeframe === "30m" || timeframe === "45m") {
        if (minute === 0) return "major";
        if (minute % 15 === 0) return "major";
        return "minor";
    }

    if (timeframe === "1h" || timeframe === "2h" || timeframe === "3h" || timeframe === "4h") {
        if (hour === 0 && minute === 0) return "major";
        if (hour === 12 && minute === 0) return "major";
        if (hour === 13 && minute === 0) return "major";
        if (hour % 6 === 0 && minute === 0) return "major";
        return "minor";
    }

    if (timeframe === "1D") {
        if (date.month() === 0 && date.date() === 1) return "major";
        if ((date.month() === 0 || date.month() === 3 || date.month() === 6 || date.month() === 9) && date.date() === 1) return "major";
        if (date.date() === 1) return "major";
        if (date.day() === 1) return "major";
        if (date.date() === 15) return "major";
        return "minor";
    }

    if (timeframe === "1W") {
        if (date.date() <= 7) return "major";
        const month = date.month();
        if ((month === 0 || month === 3 || month === 6 || month === 9) && date.date() <= 7) return "major";
        return "minor";
    }

    if (timeframe === "1M") {
        const month = date.month();
        if (month === 0 || month === 3 || month === 6 || month === 9) return "major";
        return "minor";
    }

    if (timeframe === "3M") {
        const month = date.month();
        if (month === 0) return "major";
        return "minor";
    }

    if (timeframe === "6M") {
        const month = date.month();
        if (month === 0 || month === 6) return "major";
        return "minor";
    }

    if (timeframe === "12M") {
        return "major";
    }
    
    return "minor";
};

const formatLabelText = (
    timeValue: dayjs.Dayjs, 
    timeframe: string, 
    tier: FormatTier
): string => {
    const format = getTimeFormat(timeframe);
    let text = timeValue.format(format);
    
    if (tier === "major") {
        switch(timeframe) {
            case "1D":
                if (timeValue.month() === 0 && timeValue.date() === 1) {
                    return timeValue.format("YYYY");
                }
                if (timeValue.date() === 1) {
                    return timeValue.format("MMM YYYY");
                }
                break;
            case "1W":
                if (timeValue.date() <= 7) {
                    return timeValue.format("MMM YYYY");
                }
                break;
            case "1M":
                const month = timeValue.month();
                if (month === 0) return "Q1";
                if (month === 3) return "Q2";
                if (month === 6) return "Q3";
                if (month === 9) return "Q4";
                break;
            case "3M":
                return timeValue.format("YYYY");
            case "6M":
                const half = timeValue.month() < 6 ? "H1" : "H2";
                return `${half} ${timeValue.format("YYYY")}`;
            case "12M":
                return timeValue.format("YYYY");
        }
    }
    
    return text;
};

const getOptimalInterval = (barWidth: number, timeframe: string): number => {
    const width = barWidth;

    if (timeframe.includes("s")) {
        if (width < 15) return 20;
        if (width < 25) return 15;
        if (width < 40) return 10;
        if (width < 60) return 6;
        return 3;
    }

    if (timeframe.includes("m")) {
        if (width < 20) return 12;
        if (width < 35) return 8;
        if (width < 50) return 4;
        return 2;
    }
    
    if (width < 30) return 6;
    if (width < 50) return 3;
    return 1;
};

export function DatesBar(props: {
    data: CandleDataset[];
    canvasWidth: number;
    canvasHeight: number;
    candleWidth: number;
    spacing: number;
    chartHeight: number;
    bottomPadding: number;
    timeframe: string;
    scaleX?: SharedValue<number>;
    timeOrigin: number;
    barInterval: number;
}) {
    const fontSize = 10;
    // useChartFont (а не useFont из Skia): грузит шрифт с ретраями и кэшем.
    // Вызов useFont(fontSize) передал бы размер как ИСТОЧНИК шрифта —
    // typeface остался бы null и подписи дат не появился бы никогда.
    const font = useChartFont(fontSize);

    // Зум (scaleX) отслеживаем реактивно: на JS пересчитываются только
    // counter-масштаб глифов и фильтр близости меток. Позиции считает
    // группа канваса на UI-потоке (translateX + scaleX) — метки двигаются
    // единым целым со свечами; панорамирование вовсе без JS-перерисовок.
    const [viewportTick, setViewportTick] = useState(0);
    const bumpViewport = useCallback(() => {
        setViewportTick((tick) => tick + 1);
    }, []);

    useAnimatedReaction(
        () => props.scaleX?.value ?? 1,
        (current, previous) => {
            if (previous != null && current === previous) {
                return;
            }
            runOnJS(bumpViewport)();
        },
        [props.scaleX]
    );

    // viewportTick участвует только как триггер перерисовки на каждый кадр зума
    void viewportTick;

    const currentScale = props.scaleX?.value ?? 1;
    
    const allLabels = useMemo(() => {
        return props.data.map((bar, index) => {
            let timeValue: dayjs.Dayjs;
            let timestamp = bar.time;
            
            if (typeof timestamp === 'number') {
                const isSeconds = timestamp < 10000000000;
                const ms = isSeconds ? timestamp * 1000 : timestamp;
                timeValue = dayjs(ms);
            } else {
                timeValue = dayjs(timestamp);
            }
            
            if (!timeValue.isValid()) {
                return null;
            }
            
            const tier = getDateTier(timeValue.valueOf(), props.timeframe);
            const text = formatLabelText(timeValue, props.timeframe, tier);
            
            return {
                text,
                tier,
                index,
                time: typeof timestamp === 'number'
                    ? (timestamp < 10000000000 ? timestamp : Math.floor(timestamp / 1000))
                    : Math.floor(timeValue.valueOf() / 1000),
                timestamp: String(timestamp),
                timeValue,
            };
        }).filter(Boolean);
    }, [props.data, props.timeframe]);
    
    const barStep = props.candleWidth + props.spacing;

    const indexToPositionX = (time: number) => {
        // Мировая координата: позицию двигает группа канваса
        // (translateX + scaleX) на UI-потоке — метки идут единым целым
        // со свечами, без задержек JS
        return timeToBarX(time, props.timeOrigin, props.barInterval, barStep) + props.candleWidth / 2;
    };

    // Counter-масштаб вокруг якоря метки: внешняя группа умножает всё на scaleX,
    // вложенная делит — глифы и штрихи рисуются в исходном размере, а позиция
    // (якорь) проходит без изменений: screen = anchor * scaleX + cameraX
    const invScaleX = 1 / (currentScale || 1);
    const counterX = (anchorX: number) => [
        { translateX: anchorX * (1 - invScaleX) },
        { scaleX: invScaleX },
    ];
    
    // Пока шрифт не загружен, компонент не исчезает целиком: вертикальные
    // линии сетки рисуются сразу, а сами даты появляются автоматически.
    const effectiveBarWidth = (props.candleWidth + props.spacing) * currentScale;
    const interval = getOptimalInterval(effectiveBarWidth, props.timeframe);
    
    const majorItems: any[] = [];
    const minorItems: any[] = [];
    
    const firstItem = allLabels[0];
    const lastItem = allLabels[allLabels.length - 1];
    
    for (let i = 0; i < allLabels.length; i++) {
        const item = allLabels[i];
        if (!item) continue;
        
        const x = indexToPositionX(item.time);
        const isMandatory = (firstItem && item.index === firstItem.index) || 
                           (lastItem && item.index === lastItem.index);
        
        if (item.tier === "major" || isMandatory) {
            majorItems.push({
                ...item,
                x,
                // Экранные пиксели для фильтра близости меток при зуме
                xScreen: x * currentScale,
                textWidth: item.text.length * 6,
                isMandatory,
            });
        } else if (i % interval === 0) {
            minorItems.push({
                ...item,
                x,
                xScreen: x * currentScale,
                textWidth: item.text.length * 6,
            });
        }
    }
    
    let allCandidates = [...majorItems, ...minorItems];
    allCandidates.sort((a, b) => a.x - b.x);
    
    const minDistance = effectiveBarWidth < 30 ? 40 : effectiveBarWidth < 50 ? 55 : 70;
    const visibleItems: any[] = [];
    
    for (const item of allCandidates) {
        if (item.isMandatory) {
            visibleItems.push(item);
            continue;
        }
        
        if (visibleItems.length === 0) {
            visibleItems.push(item);
            continue;
        }
        
        const lastItem = visibleItems[visibleItems.length - 1];
        // Расстояние — в экранных пикселях (xScreen); рисуем по мировому x
        const distance = item.xScreen - lastItem.xScreen;
        
        if (distance >= minDistance) {
            visibleItems.push(item);
        } else if (item.tier === "major" && lastItem.tier === "minor" && !lastItem.isMandatory) {
            visibleItems[visibleItems.length - 1] = item;
        }
    }
    
    const isNarrow = effectiveBarWidth < 35 && props.timeframe.includes("s");
    
    return (
        <Group>
            {visibleItems.map((item, i) => {
                const finalFontSize = isNarrow ? 8 : (item.tier === "major" ? 11 : 9);
                
                return (
                    <Group key={`group-${item.index}-${i}`} transform={counterX(item.x)}>
                        {font && (
                            <Text
                                x={item.x - item.textWidth / 2}
                                y={props.canvasHeight - finalFontSize}
                                text={item.text}
                                font={font}
                                color={item.tier === "major" ? "#ffffff" : "#9CA3AF"}
                            />
                        )}

                        <Line
                            p1={{ x: item.x, y: 0 }}
                            p2={{ x: item.x, y: props.chartHeight - props.bottomPadding }}
                            color="#9CA3AF"
                            strokeWidth={item.tier === "major" ? 0.5 : 0.3}
                            opacity={item.tier === "major" ? 0.4 : 0.2}
                        />
                    </Group>
                );
            })}
        </Group>
    );
}
