import { Canvas, Group, useCanvasSize } from '@shopify/react-native-skia';
import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { CandleDataset } from '../../../dto/dto';
import { useSettings } from '../../../hooks/useSettings';
import { ToolBar } from '../toolbar/toolbar';
import { Bars } from './chartType/Bars';
import { Candles } from './chartType/Candles';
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
    pricePanel: {
        width: 60,
        backgroundColor: "#1E1E2E",
        borderTopRightRadius: 12,
        borderBottomRightRadius: 12,
        justifyContent: "space-between",
        paddingVertical: 10,
        alignItems: "flex-end",
        paddingRight: 8,
    },
    priceText: {
        color: "#AAAAAA",
        fontSize: 10,
        fontWeight: "500",
    },
    hitSlop: {
        position: 'absolute',
        right: 0,
        backgroundColor: 'rgba(255, 0, 0, 0.64)',
        borderWidth: 1,
        borderColor: 'red',
    },
});

const ChartComponent = (
    props: {data: CandleDataset[], timeframe?: string, chartType: string},
) => {
    const candleWidth = 10;
    const spacing = 2;
    const bottomPadding = 20;
    const leftMargin = candleWidth * 2;

    const { ref, size } = useCanvasSize();
    
    const { settings } = useSettings()

    const touchX = useSharedValue(0);
    const touchY = useSharedValue(0);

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

    const { prices, minPrice, maxPrice } = useMemo(() => {
        const pricesArray = props.data.flatMap(c => [c.high, c.low, c.open, c.close]);
        const min = Math.min(...pricesArray);
        const max = Math.max(...pricesArray);
        return { prices: pricesArray, minPrice: min, maxPrice: max };
    }, [props.data]);

    const timeframe = props.timeframe ?? '1m';


    const screenToWorld = (screenX: number, screenY: number) => {
        'worklet';
        const worldX = (screenX - cameraX.value) / scaleX.value;
        const worldY = (screenY - cameraY.value) / scaleY.value;
        console.log(cameraX.value)
        return { x: worldX, y: worldY };
    };

    const moveToLastCandle = () => {
        'worklet';
        if (props.data.length === 0 || size.width === 0) return;
        
        const lastCandleX = (props.data.length - 1) * (candleWidth + spacing) + leftMargin + candleWidth;
        cameraX.value = -lastCandleX + size.width - size.width/2;
        cameraY.value = props.data[props.data.length - 1].high + size.height/2;
    };

    React.useEffect(() => {
        moveToLastCandle();
    }, [size.width]);

    const screenTouchX = useSharedValue(-100);
    const screenTouchY = useSharedValue(-100);

    const touch = Gesture.Tap()
        .onEnd((e) => {
            'worklet';
            
            screenTouchX.value = e.x;
            screenTouchY.value = e.y;
            
            const worldPos = screenToWorld(e.x, e.y);
            touchX.value = worldPos.x;
            touchY.value = worldPos.y;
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
                )
            case "bars":
                return (
                    <Bars 
                        data={props.data} 
                        spacingBetweenBars={spacing} 
                        barWidth={candleWidth} 
                        canvasHeight={size.height} 
                        canvasWidth={size.width} 
                        colorBullish={settings.bullishBarColor} 
                        colorBearish={settings.bearishBarColor}
                    />
                )
        }
    }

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
                                    data={props.data} 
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
                                    data={props.data}
                                    canvasHeight={size.height}
                                    canvasWidth={size.width}
                                    priceMin={minPrice}
                                    priceMax={maxPrice}
                                    scaleY={scaleY}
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
  // Кастомное сравнение для memo
  if (prevProps.data !== nextProps.data) return false;
  if (prevProps.timeframe !== nextProps.timeframe) return false;
  if (prevProps.chartType !== nextProps.chartType) return false;
  return true;
});

Chart.displayName = 'Memo(Chart)';

