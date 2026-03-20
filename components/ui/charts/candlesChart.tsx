import { CandleDataset } from '@/dto/dto';
import { Canvas, Group, useCanvasSize } from '@shopify/react-native-skia';
import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { ToolBar } from '../toolbar/toolbar';
import { Candles } from './candles';
import { DatesBar } from './datesBar';
import { PriceBar } from './priceBar';

const styles = StyleSheet.create({
    container: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "center",
        marginLeft: 20,
        marginTop: 50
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
});

export function CandleChart(
    props: {data: CandleDataset[]},
) {
    const candleWidth = 10;
    const spacing = 2;
    const topPadding = 20;
    const bottomPadding = 20;
    const leftMargin = candleWidth * 2;
    const canvasHeight = useWindowDimensions().height
    const canvasWidth = useWindowDimensions().width

    const { ref, size } = useCanvasSize();
    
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

    const prices = props.data.flatMap(data => [data.open, data.close, data.high, data.low])

    const screenToWorld = (screenX: number, screenY: number) => {
        'worklet';
        const worldX = (screenX - cameraX.value) / scaleX.value;
        const worldY = (screenY - cameraY.value) / scaleY.value;
        return { x: worldX, y: worldY };
    };

    const moveToLastCandle = () => {
        'worklet';
        if (props.data.length === 0 || size.width === 0) return;
        
        const lastCandleX = (props.data.length - 1) * (candleWidth + spacing) + leftMargin + candleWidth;
        cameraX.value = -lastCandleX + size.width - 50;
    };

    React.useEffect(() => {
        moveToLastCandle();
    }, [props.data.length, size.width]);

    const screenTouchX = useSharedValue(-100);
    const screenTouchY = useSharedValue(-100);

    const touch = Gesture.Tap()
        .onEnd((e) => {
            'worklet';
            console.log('Tap detected at:', e.x, e.y);
            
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
            "worklet"
            const newScaleX = Math.max(0.3, Math.min(5, pinchStartScaleX.value * e.scale));
            const newScaleY = Math.max(0.3, Math.min(5, pinchStartScaleY.value * e.scale));
            const focalX = e.focalX;
            const focalY = e.focalY;
            const worldX = (focalX - pinchStartX.value) / pinchStartScaleX.value;
            const worldY = (focalY - pinchStartY.value) / pinchStartScaleY.value;
            
            scaleX.value = newScaleX;
            scaleY.value = newScaleY;
            console.log(`scaleY сукаааааа: ${scaleY.value}`)
            console.log(`scaleX сукаааааа: ${scaleX.value}`)

            cameraX.value = focalX - worldX * newScaleX;
            cameraY.value = focalY - worldY * newScaleY;
        });

    const gestures = Gesture.Simultaneous(pan, pinch, touch);
    
    const transformCandles = useDerivedValue(() => [
        { translateX: cameraX.value },
        { translateY: cameraY.value },
        { scaleX: scaleX.value },
        { scaleY: scaleY.value },
    ]);

    const transformPrice = useDerivedValue(() => [
        { translateY: cameraY.value },
    ]);

    const transformDates = useDerivedValue(() => [
        { translateX: cameraX.value },
    ]);


    return (
        <View style={styles.container}>
            <ToolBar/>
            <View style={styles.chartContainer}>
                <View style={styles.canvasContainer}>
                    <GestureDetector gesture={gestures}>
                        <Canvas 
                            ref={ref}
                            style={{ width: '100%', height: 400, backgroundColor: '#0a0c10' }}
                        >
                            <Group transform={transformPrice}>
                                <PriceBar
                                    data={prices}
                                    canvasHeight={canvasHeight}
                                    canvasWidth={canvasWidth}
                                    cameraY={cameraY}
                                    leftMargin={leftMargin}
                                    chartHeight={canvasHeight}
                                    topPadding={topPadding}
                                    bottomPadding={bottomPadding}
                                    scale={scaleY}
                                />
                            </Group>

                            <Group transform={transformDates}>
                                <DatesBar
                                    data={props.data}
                                    canvasWidth={canvasWidth}
                                    candleWidth={candleWidth}
                                    spacing={spacing}
                                    leftMargin={leftMargin}
                                    cameraX={cameraX}
                                    scale={scaleX}
                                    chartHeight={canvasHeight}
                                    bottomPadding={bottomPadding} 
                                    canvasHeight={canvasHeight}/>
                            </Group>

                            <Group transform={transformCandles}>
                                <Candles 
                                    data={props.data}
                                    spacing={spacing}
                                    canvasHeight={canvasHeight}
                                    candleWidth={candleWidth}
                                    leftMargin={leftMargin}
                                    topPadding={topPadding}
                                    bottomPadding={bottomPadding}/>
                            </Group>
                        </Canvas>
                    </GestureDetector>
                </View>
            </View>
        </View>
    );
}
