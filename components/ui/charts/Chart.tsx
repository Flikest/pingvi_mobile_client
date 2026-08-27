import { Canvas, Group, useCanvasRef } from '@shopify/react-native-skia';
import React, { memo, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS, useAnimatedReaction, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { CandleDataset } from '../../../dto/dto';
import { useSettings } from '../../../hooks/useSettings';
import { ToolBar } from '../toolbar/toolbar';
import { Bars } from './chartType/Bars';
import { Candles } from './chartType/Candles';
import { HollowCandles } from './chartType/EmptyCandles';
import { LineChart } from './chartType/Line';
import { LineWithDots } from './chartType/LineWithDots';
import { RenkoChart } from './chartType/Renko';
import { StepChart } from './chartType/SteppedLine';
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
    
    const onLayout = (event: any) => {
        const { width, height } = event.nativeEvent.layout;
        if (width > 0 && height > 0) {
            setSize({ width, height });
        }
    };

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
    const cameraOffset = useSharedValue(0);
    
    const pendingAddCount = useSharedValue(0);

    const { minPrice, maxPrice } = useMemo(() => {
        if (props.data.length === 0) {
            return { minPrice: 0, maxPrice: 0 };
        }
        const pricesArray = props.data.flatMap(c => [c.high, c.low, c.open, c.close]);
        const min = Math.min(...pricesArray);
        const max = Math.max(...pricesArray);
        return { minPrice: min, maxPrice: max };
    }, [props.data]);

    const timeframe = props.timeframe ?? '1m';

    const screenToWorld = (screenX: number, screenY: number) => {
        'worklet';
        const worldX = (screenX - cameraX.value) / scaleX.value;
        const worldY = (screenY - cameraY.value) / scaleY.value;
        return { x: worldX, y: worldY };
    };

    const moveToLastCandle = () => {
        if (props.data.length === 0 || size.width === 0 || size.height === 0) return;

        const lastCandle = props.data[props.data.length - 1];
        const lastCandleCenterX =
            (props.data.length - 1) * (candleWidth + spacing) + candleWidth / 2;

        cameraX.value = -lastCandleCenterX + size.width / 2;

        // Must match PriceCoordinateTransform.priceToY:
        // worldY = canvasHeight * -(price - paddedMin) / paddedRange  (negative upward)
        const priceRange = maxPrice - minPrice;
        if (priceRange <= 0) {
            cameraY.value = size.height / 2;
            return;
        }

        const padding = priceRange * 0.1;
        const paddedMin = minPrice - padding;
        const paddedRange = priceRange + padding * 2;

        const targetPrice = (lastCandle.high + lastCandle.low) / 2;
        const worldY = size.height * -((targetPrice - paddedMin) / paddedRange);

        // screenY = worldY * scaleY + cameraY  →  center target on screen
        cameraY.value = size.height / 2 - worldY * scaleY.value;
    };


    useEffect(() => {
        if (props.data.length > 0) {
            moveToLastCandle();
        }
    }, [size.width, size.height]);

    const touch = Gesture.Tap()
        .onEnd((e) => {
            'worklet';
            screenToWorld(e.x, e.y);
        });

    const pan = Gesture.Pan()
        .onStart(() => {
            "worklet"
            panStartX.value = cameraX.value;
            panStartY.value = cameraY.value;
        })
        .onUpdate((e) => {
            "worklet"
            cameraX.value = panStartX.value + e.translationX;
            cameraY.value = panStartY.value + e.translationY;
        });

    const pinch = Gesture.Pinch()
        .onStart((e) => {
            "worklet";
            pinchStartScaleX.value = scaleX.value;
            pinchStartScaleY.value = scaleY.value;
            pinchStartX.value = cameraX.value;
            pinchStartY.value = cameraY.value;
        })
        .onUpdate((e) => {
            "worklet";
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

    const gesturesChart = Gesture.Simultaneous(pan, pinch, touch);
    
    const transformCandles = useDerivedValue(() => [
        { translateX: cameraX.value + cameraOffset.value },
        { translateY: cameraY.value },
        { scaleY: scaleY.value },
        { scaleX: scaleX.value },
    ]);

    const transformPrice = useDerivedValue(() => [
        { translateY: cameraY.value },
        { scaleY: scaleY.value },
    ]);

    const transformDates = useDerivedValue(() => [
        { translateX: cameraX.value + cameraOffset.value },
        { scaleX: scaleX.value }
    ]);

    function renderChart(type: string) {
        switch (type) {
            case "japanese_candles":
                return (
                    <Candles data={props.data}
                        spacingBetweenCandles={spacing}
                        candleWidth={candleWidth}
                        canvasHeight={size.height}
                        canvasWidth={size.width}
                        colorBullishCandle={settings.bullishBarColor}
                        colorBearishCandle={settings.bearishBarColor}
                    />
                );
            case "bars":
                return (
                    <Bars 
                        data={props.data} 
                        spacingBetweenBars={spacing+5} 
                        barWidth={candleWidth} 
                        canvasHeight={size.height}
                        canvasWidth={size.width}
                        colorBullishBar={settings.bullishBarColor} 
                        colorBearishBar={settings.bearishBarColor}
                        
                    />
                );
            case "empty_candles":
                return (
                    <HollowCandles 
                        data={props.data}
                        spacingBetweenCandles={spacing} 
                        candleWidth={candleWidth} 
                        canvasHeight={size.height} 
                        canvasWidth={size.width} 
                        colorBullishCandle={settings.bullishBarColor} 
                        colorBearishCandle={settings.bearishBarColor}
                    />
                )
            case "line": 
                return (
                    <LineChart 
                        data={props.data}
            canvasHeight={size.height} 
            canvasWidth={size.width} 
            color={props.data[props.data.length-1]?.close > props.data[props.data.length-1]?.open ? settings.bullishBarColor : settings.bearishBarColor}
            strokeWidth={2}
                    />
                )
            case "line_with_dots":
                return (
                    <LineWithDots 
                        data={props.data}
                        canvasHeight={size.height} 
                        canvasWidth={size.width} 
                        color={props.data[props.data.length-1].close > props.data[props.data.length-1].open ? settings.bullishBarColor : settings.bearishBarColor}
                    />
                )
            case "stepped_line":
                return (
                    <StepChart 
                        data={props.data}
                        canvasHeight={size.height} 
                        canvasWidth={size.width} 
                        color={props.data[props.data.length-1].close > props.data[props.data.length-1].open ? settings.bullishBarColor : settings.bearishBarColor}
                        strokeWidth={5}
                        dotRadius={8} 
                        dotColor={props.data[props.data.length-1].close > props.data[props.data.length-1].open ? settings.bullishBarColor : settings.bearishBarColor}
                        valueKey={"close"}
                        showDots={true}
                        stepType={"default"}
                    />
                )
            case "renko":
                return (
                    <RenkoChart 
                        data={props.data}
                        brickSize={10} // Ценовой шаг в пунктах, НЕ в пикселях!
                        blockWidth={20} // Ширина блока в пикселях
                        spacingBetweenBlocks={2} // Расстояние между блоками в пикселях
                        canvasHeight={size.height} 
                        canvasWidth={size.width} 
                        colorBullish={settings.bullishBarColor} 
                        colorBearish={settings.bearishBarColor}
                        showWicks={true}
                    />
                )
            default:
                return null;
        }
    }

    const loadMoreDataJS = () => {
        if (isLoadingMore.value) return;
        
        isLoadingMore.value = true;

        try {
            const newData = props.uponReachingLeftEdge();
            
            if (newData && newData.length > 0) {
                
                const addedWidth = newData.length * (candleWidth + spacing);
                
                cameraOffset.value = cameraOffset.value - addedWidth;
                pendingAddCount.value = newData.length;
                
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
    };

    useAnimatedReaction(
        () => {
            return {
                cameraX: cameraX.value,
                dataLength: props.data.length,
                offset: cameraOffset.value,
            };
        },
        (current) => {
            'worklet';
            
            if (isLoadingMore.value || current.dataLength === 0) {
                return;
            }

            const dataWidth = current.dataLength * (candleWidth + spacing);
            const threshold = dataWidth * 0.1;
            
            const effectiveX = current.cameraX + current.offset;
            
            if (effectiveX > -threshold) {
                runOnJS(loadMoreDataJS)();
            }
        }
    );

    const memoizedData = useMemo(() => props.data, [props.data]);

    return (
        <View style={styles.container}>
            <ToolBar/>
            <View style={styles.chartContainer}>
                <View style={styles.canvasContainer}>
                    <GestureDetector gesture={gesturesChart}>
                        <Canvas 
                            ref={ref}
                            style={{ width: '100%', height: 400, backgroundColor: '#0a0c10' }}
                        >
                            <Group transform={transformDates}>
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
                                />
                            </Group>

                            <Group transform={transformPrice}>
                                <PriceBar 
                                    data={memoizedData}
                                    canvasHeight={size.height}
                                    canvasWidth={size.width}
                                    priceMin={minPrice}
                                    priceMax={maxPrice}
                                    scaleY={scaleY}
                                    cameraY={cameraY}
                                    colorBullishCandle={settings.bullishBarColor}
                                    colorBearishCandle={settings.bearishBarColor}
                                />
                            </Group>

                            <Group transform={transformCandles}>
                                {renderChart(props.chartType)}
                            </Group>
                        </Canvas>
                    </GestureDetector>
                </View>
            </View>
        </View>
    );
}

ChartComponent.displayName = 'Chart';

export const Chart = memo(ChartComponent, (prevProps, nextProps) => {
    if (prevProps.data.length !== nextProps.data.length) return false;
    if (prevProps.data !== nextProps.data) return false;
    if (prevProps.timeframe !== nextProps.timeframe) return false;
    if (prevProps.chartType !== nextProps.chartType) return false;
    return true;
});

Chart.displayName = 'Memo(Chart)';
