import { Canvas, Circle, DashPathEffect, Group, Line, useCanvasRef } from '@shopify/react-native-skia';
import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS, useAnimatedReaction, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { CandleDataset } from '../../../dto/dto';
import { useSettings } from '../../../hooks/useSettings';
import { ToolBar } from '../toolbar/toolbar';
import { getBarInterval, getPriceBounds, timeToBarX } from './chartLayout';
import { Bars } from './chartType/Bars';
import { Candles } from './chartType/Candles';
import { HollowCandles } from './chartType/EmptyCandles';
import { DatesBar } from './datesBar';
import { PriceBar } from './priceBar';

const styles = StyleSheet.create({
    container: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "center",
        marginLeft: 20,
    },
    chartContainer: {
        borderRadius: 100,
        width: "100%",
        backgroundColor: "#0B0E14",
        flexDirection: "row",
    },
    canvasContainer: {
        flex: 1,
        height: 400,
    },
});

const ChartComponent = (
    props: {
        data: CandleDataset[],
        timeframe?: string,
        chartType: string,
        uponReachingLeftEdge: () => CandleDataset[],
        onDataUpdate?: (newData: CandleDataset[]) => void,
    },
) => {
    const candleWidth = 10;
    const spacing = 2;
    const bottomPadding = 20;

    const ref = useCanvasRef();
    const [size, setSize] = React.useState({ width: 400, height: 400 });
    const [cursorVisible, setCursorVisible] = useState(false);
    const [isCursorTouched, setIsCursorTouched] = useState(false);
    
    const onLayout = useCallback((event: any) => {
        const { width, height } = event.nativeEvent.layout;
        if (width > 0 && height > 0) {
            setSize({ width, height });
        }
    }, []);

    const { settings } = useSettings();

    const dataRef = useRef(props.data);
    useEffect(() => {
        dataRef.current = props.data;
    }, [props.data]);

    const cameraX = useSharedValue(0);
    const cameraY = useSharedValue(20);

    const scaleX = useSharedValue(1);
    const scaleY = useSharedValue(1);
    
    const panStartX = useSharedValue(0);
    const panStartY = useSharedValue(0);
    
    const pinchStartX = useSharedValue(0);
    const pinchStartY = useSharedValue(0);
    const pinchStartScaleX = useSharedValue(1);
    const pinchStartScaleY = useSharedValue(1);

    const isLoadingMore = useSharedValue(false);
    const leftmostBarX = useSharedValue(0);

    // Позиция курсора в мировых координатах
    const cursorX = useSharedValue<number>(0);
    const cursorY = useSharedValue<number>(0);

    // Трансформация для курсора
    const cursorTransform = useDerivedValue(() => [
        { translateX: cameraX.value },
        { translateY: cameraY.value },
        { scaleX: scaleX.value },
        { scaleY: scaleY.value },
    ]);

    // Линии курсора в мировых координатах
    const verticalLineStart = useDerivedValue(() => ({ 
        x: cursorX.value, 
        y: -10000 
    }));
    const verticalLineEnd = useDerivedValue(() => ({ 
        x: cursorX.value, 
        y: 10000 
    }));
    
    const horizontalLineStart = useDerivedValue(() => ({ 
        x: -10000, 
        y: cursorY.value 
    }));
    const horizontalLineEnd = useDerivedValue(() => ({ 
        x: 10000, 
        y: cursorY.value 
    }));

    // Opacity для курсора
    const cursorOpacity = useDerivedValue(() => {
        'worklet';
        return cursorVisible ? 1 : 0;
    });

    // Opacity для внешних кругов курсора
    const cursorGlowOpacity1 = useDerivedValue(() => {
        'worklet';
        return cursorVisible ? 0.15 : 0;
    });

    const cursorGlowOpacity2 = useDerivedValue(() => {
        'worklet';
        return cursorVisible ? 0.05 : 0;
    });

    const timeOriginRef = useRef<number | null>(null);
    const isPrependRef = useRef(false);
    const priceBoundsRef = useRef<{ min: number; max: number } | null>(null);

    // Мемоизация timeOrigin
    const timeOrigin = useMemo(() => {
        if (timeOriginRef.current === null && props.data.length > 0) {
            timeOriginRef.current = props.data[0].time;
        }
        return timeOriginRef.current ?? props.data[0]?.time ?? 0;
    }, [props.data]);

    const barInterval = useMemo(() => getBarInterval(props.data), [props.data]);
    const barStep = candleWidth + spacing;

    const rawPriceBounds = useMemo(() => getPriceBounds(props.data), [props.data]);

    const { min, max } = useMemo(() => {
        if (!priceBoundsRef.current) {
            priceBoundsRef.current = rawPriceBounds;
            return rawPriceBounds;
        }

        if (isPrependRef.current) {
            isPrependRef.current = false;
            const expanded = {
                min: Math.min(priceBoundsRef.current.min, rawPriceBounds.min),
                max: Math.max(priceBoundsRef.current.max, rawPriceBounds.max),
            };
            priceBoundsRef.current = expanded;
            return expanded;
        }

        priceBoundsRef.current = rawPriceBounds;
        return rawPriceBounds;
    }, [rawPriceBounds]);

    // Мемоизация chartLayoutProps
    const chartLayoutProps = useMemo(() => ({
        timeOrigin,
        barInterval,
        priceMin: min,
        priceMax: max,
    }), [timeOrigin, barInterval, min, max]);

    const timeframe = props.timeframe ?? '1m';

    // screenToWorld - не хук, поэтому может быть в useCallback
    const screenToWorld = useCallback((screenX: number, screenY: number) => {
        'worklet';
        const worldX = (screenX - cameraX.value) / scaleX.value;
        const worldY = (screenY - cameraY.value) / scaleY.value;
        return { x: worldX, y: worldY };
    }, []);

    const moveToLastCandle = useCallback(() => {
        if (props.data.length === 0 || size.width === 0 || size.height === 0) return;

        const lastCandle = props.data[props.data.length - 1];
        const lastCandleCenterX =
            timeToBarX(lastCandle.time, timeOrigin, barInterval, barStep) + candleWidth / 2;

        cameraX.value = size.width / 2 - lastCandleCenterX * scaleX.value;

        const priceRange = max - min;
        if (priceRange <= 0) {
            cameraY.value = size.height / 2;
            return;
        }

        const padding = priceRange * 0.1;
        const paddedMin = min - padding;
        const paddedRange = priceRange + padding * 2;

        const targetPrice = (lastCandle.high + lastCandle.low) / 2;
        const worldY = size.height * -((targetPrice - paddedMin) / paddedRange);

        cameraY.value = size.height / 2 - worldY * scaleY.value;
    }, [props.data, size.width, size.height, timeOrigin, barInterval, barStep, min, max]);

    useEffect(() => {
        if (props.data.length > 0 && size.width > 0 && size.height > 0) {
            moveToLastCandle();
        }
    }, [moveToLastCandle, props.data.length]);

    useLayoutEffect(() => {
        if (props.data.length > 0) {
            leftmostBarX.value = timeToBarX(props.data[0].time, timeOrigin, barInterval, barStep);
        }
    }, [props.data, timeOrigin, barInterval, barStep]);

    // Жест для перемещения курсора (только если курсор активен)
    const cursorGesture = Gesture.Pan()
        .onStart((e) => {
            'worklet';
            if (cursorVisible) {
                const worldPos = screenToWorld(e.x, e.y);
                cursorX.value = worldPos.x;
                cursorY.value = worldPos.y;
                runOnJS(setIsCursorTouched)(true);
            }
        })
        .onUpdate((e) => {
            'worklet';
            if (cursorVisible && isCursorTouched) {
                const worldPos = screenToWorld(e.x, e.y);
                cursorX.value = worldPos.x;
                cursorY.value = worldPos.y;
            }
        })
        .onEnd(() => {
            'worklet';
            runOnJS(setIsCursorTouched)(false);
        });

    // Жест для перемещения курсора по тапу (только если курсор активен)
    const tapGesture = Gesture.Tap()
        .onEnd((e) => {
            'worklet';
            if (cursorVisible) {
                const worldPos = screenToWorld(e.x, e.y);
                cursorX.value = worldPos.x;
                cursorY.value = worldPos.y;
            }
        });

    // Жест для панорамирования графика (работает всегда, когда курсор выключен)
    const panGesture = Gesture.Pan()
        .onStart(() => {
            "worklet"
            // Если курсор активен - игнорируем жест
            if (cursorVisible) {
                return;
            }
            panStartX.value = cameraX.value;
            panStartY.value = cameraY.value;
        })
        .onUpdate((e) => {
            "worklet"
            // Если курсор активен - игнорируем жест
            if (cursorVisible) {
                return;
            }
            cameraX.value = panStartX.value + e.translationX;
            cameraY.value = panStartY.value + e.translationY;
        });

    // Жест для масштабирования (работает всегда, когда курсор выключен)
    const pinchGesture = Gesture.Pinch()
        .onStart((e) => {
            "worklet";
            // Если курсор активен - игнорируем жест
            if (cursorVisible) {
                return;
            }
            pinchStartScaleX.value = scaleX.value;
            pinchStartScaleY.value = scaleY.value;
            pinchStartX.value = cameraX.value;
            pinchStartY.value = cameraY.value;
        })
        .onUpdate((e) => {
            "worklet";
            // Если курсор активен - игнорируем жест
            if (cursorVisible) {
                return;
            }
            const newScaleX = Math.max(0.3, Math.min(5, pinchStartScaleX.value * e.scale));
            const newScaleY = Math.max(0.3, Math.min(5, pinchStartScaleY.value * e.scale));
            const focalX = e.focalX;
            const focalY = e.focalY;
            const worldX = (focalX - pinchStartX.value) / pinchStartScaleX.value;
            const worldY = (focalY - pinchStartY.value) / pinchStartScaleY.value;
            
            scaleX.value = newScaleX;
            scaleY.value = newScaleY;
            cameraX.value = focalX - worldX * newScaleX;
            cameraY.value = focalY - worldY * newScaleY;
        });

    // Создаем композитный жест, который обрабатывает все жесты одновременно
    const composedGesture = useMemo(() => 
        Gesture.Simultaneous(
            panGesture,
            pinchGesture,
            tapGesture,
            cursorGesture
        ), [panGesture, pinchGesture, tapGesture, cursorGesture]
    );
    
    // Трансформации для элементов графика
    const transformCandles = useDerivedValue(() => [
        { translateX: cameraX.value },
        { translateY: cameraY.value },
        { scaleY: scaleY.value },
        { scaleX: scaleX.value },
    ]);

    const transformPrice = useDerivedValue(() => [
        { translateY: cameraY.value },
        { scaleY: scaleY.value },
    ]);

    const transformDates = useDerivedValue(() => [
        { translateX: cameraX.value },
        { scaleX: scaleX.value }
    ]);

    const renderChart = useCallback((type: string) => {
        switch (type) {
            case "japanese_candles":
                return (
                    <Candles 
                        key="candles"
                        data={props.data}
                        spacingBetweenCandles={spacing}
                        candleWidth={candleWidth}
                        canvasHeight={size.height}
                        canvasWidth={size.width}
                        colorBullishCandle={settings.bullishBarColor}
                        colorBearishCandle={settings.bearishBarColor}
                        {...chartLayoutProps}
                    />
                );
            case "bars":
                return (
                    <Bars 
                        key="bars"
                        data={props.data} 
                        spacingBetweenBars={spacing+5} 
                        barWidth={candleWidth} 
                        canvasHeight={size.height}
                        canvasWidth={size.width}
                        colorBullishBar={settings.bullishBarColor} 
                        colorBearishBar={settings.bearishBarColor}
                        {...chartLayoutProps}
                    />
                );
            case "empty_candles":
                return (
                    <HollowCandles 
                        key="empty_candles"
                        data={props.data}
                        spacingBetweenCandles={spacing} 
                        candleWidth={candleWidth} 
                        canvasHeight={size.height} 
                        canvasWidth={size.width} 
                        colorBullishCandle={settings.bullishBarColor} 
                        colorBearishCandle={settings.bearishBarColor}
                        {...chartLayoutProps}
                    />
                );
            default:
                return null;
        };
    }, [props.data, size.height, size.width, settings.bullishBarColor, settings.bearishBarColor, chartLayoutProps]);

    const loadMoreDataJS = useCallback(() => {
        if (isLoadingMore.value) return;
        
        isLoadingMore.value = true;

        try {
            const newData = props.uponReachingLeftEdge();
            
            if (newData && newData.length > 0) {
                isPrependRef.current = true;

                if (props.onDataUpdate) {
                    const updatedData = [...newData, ...props.data];
                    props.onDataUpdate(updatedData);
                }
            }
        } catch (error) {
            console.error('Error:', error);
        } finally {
            setTimeout(() => {
                isLoadingMore.value = false;
            }, 200);
        }
    }, [props.uponReachingLeftEdge, props.onDataUpdate, props.data]);

    useAnimatedReaction(
        () => ({
            cameraX: cameraX.value,
            scaleX: scaleX.value,
            leftmostX: leftmostBarX.value,
        }),
        (current) => {
            'worklet';
            
            if (isLoadingMore.value) {
                return;
            }

            const visibleLeftWorldX = -current.cameraX / current.scaleX;
            const threshold = barStep * 3;
            
            if (visibleLeftWorldX <= current.leftmostX + threshold) {
                runOnJS(loadMoreDataJS)();
            }
        }
    );

    // Мемоизация данных для дочерних компонентов
    const memoizedData = useMemo(() => {
        return props.data;
    }, [props.data.length, props.data[props.data.length - 1]?.time]);

    // Переключение видимости курсора через ToolBar
    const toggleCursor = useCallback(() => {
        const newState = !cursorVisible;
        setCursorVisible(newState);
        
        if (newState) {
            if (cursorX.value === 0 && cursorY.value === 0 && size.width > 0 && size.height > 0) {
                const centerWorld = screenToWorld(size.width / 2, size.height / 2);
                cursorX.value = centerWorld.x;
                cursorY.value = centerWorld.y;
            }
        }
    }, [cursorVisible, size.width, size.height, screenToWorld]);

    // Мемоизация дочерних компонентов
    const datesBarComponent = useMemo(() => (
        <DatesBar 
            data={memoizedData}
            canvasWidth={size.width} 
            canvasHeight={size.height} 
            candleWidth={candleWidth} 
            spacing={spacing} 
            chartHeight={size.height} 
            bottomPadding={bottomPadding} 
            timeframe={timeframe}
            scaleX={scaleX}
            timeOrigin={timeOrigin}
            barInterval={barInterval}
        />
    ), [memoizedData, size.width, size.height, timeframe, scaleX, timeOrigin, barInterval]);

    const priceBarComponent = useMemo(() => (
        <PriceBar 
            data={memoizedData}
            canvasHeight={size.height}
            canvasWidth={size.width}
            priceMin={min}
            priceMax={max}
            scaleY={scaleY}
            cameraY={cameraY}
            colorBullishCandle={settings.bullishBarColor}
            colorBearishCandle={settings.bearishBarColor}
        />
    ), [memoizedData, size.height, size.width, min, max, settings.bullishBarColor, settings.bearishBarColor]);

    const chartComponent = useMemo(() => renderChart(props.chartType), [renderChart, props.chartType]);

    // Мемоизация курсора - теперь все useDerivedValue объявлены на верхнем уровне
    const cursorComponent = useMemo(() => (
        <Group transform={cursorTransform}>
            {/* Вертикальная пунктирная линия */}
            <Line
                p1={verticalLineStart}
                p2={verticalLineEnd}
                color="#99a1b3"
                strokeWidth={1}
                opacity={cursorOpacity}
            >
                <DashPathEffect intervals={[6, 4]}/>
            </Line>

            {/* Горизонтальная пунктирная линия */}
            <Line
                p1={horizontalLineStart}
                p2={horizontalLineEnd}
                color="#99a1b3"
                strokeWidth={1}
                opacity={cursorOpacity}
            >
                <DashPathEffect intervals={[6, 4]}/>
            </Line>

            {/* Центральная точка */}
            <Circle
                cx={cursorX}
                cy={cursorY}
                r={5}
                color="#2962FF"
                opacity={cursorOpacity}
            />
            
            {/* Внешний круг - эффект свечения */}
            <Circle
                cx={cursorX}
                cy={cursorY}
                r={12}
                color="#2962FF"
                opacity={cursorGlowOpacity1}
            />
            
            {/* Второй круг для большего свечения */}
            <Circle
                cx={cursorX}
                cy={cursorY}
                r={20}
                color="#2962FF"
                opacity={cursorGlowOpacity2}
            />
        </Group>
    ), [cursorTransform, verticalLineStart, verticalLineEnd, horizontalLineStart, horizontalLineEnd, 
        cursorX, cursorY, cursorOpacity, cursorGlowOpacity1, cursorGlowOpacity2]);

    return (
        <View style={styles.container}>
            <ToolBar 
                cursorVisible={cursorVisible}
                setCursorVisable={toggleCursor} 
            />
            <View style={styles.chartContainer}>
                <View style={styles.canvasContainer} onLayout={onLayout}>
                    <GestureDetector gesture={composedGesture}>
                        <Canvas 
                            ref={ref}
                            style={{ width: '100%', height: 400, backgroundColor: '#0a0c10' }}
                        >
                            <Group transform={transformDates}>
                                {datesBarComponent}
                            </Group>

                            <Group transform={transformPrice}>
                                {priceBarComponent}
                            </Group>

                            <Group transform={transformCandles}>
                                {chartComponent}
                            </Group>

                            {/* Курсор - всегда поверх графика */}
                            {cursorComponent}
                        </Canvas>
                    </GestureDetector>
                </View>
            </View>
        </View>
    );
}

ChartComponent.displayName = 'Chart';

// Улучшенная мемоизация компонента
export const Chart = memo(ChartComponent, (prevProps, nextProps) => {
    // Проверяем длину массива
    if (prevProps.data.length !== nextProps.data.length) return false;
    
    // Проверяем последний элемент (индикатор изменения данных)
    const prevLast = prevProps.data[prevProps.data.length - 1];
    const nextLast = nextProps.data[nextProps.data.length - 1];
    if (prevLast?.time !== nextLast?.time) return false;
    if (prevLast?.close !== nextLast?.close) return false;
    
    // Проверяем первый элемент для случая с добавлением данных слева
    const prevFirst = prevProps.data[0];
    const nextFirst = nextProps.data[0];
    if (prevFirst?.time !== nextFirst?.time) return false;
    
    // Проверяем остальные пропсы
    if (prevProps.timeframe !== nextProps.timeframe) return false;
    if (prevProps.chartType !== nextProps.chartType) return false;
    if (prevProps.uponReachingLeftEdge !== nextProps.uponReachingLeftEdge) return false;
    if (prevProps.onDataUpdate !== nextProps.onDataUpdate) return false;
    
    return true;
});

Chart.displayName = 'Memo(Chart)';
