import { Canvas, Group, Line, useCanvasSize } from '@shopify/react-native-skia';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { ToolBar } from '../toolbar/toolbar';
import { Candles } from './candles';
import { PriceLabels } from './priceLabels';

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

export type CandleDataset = {
    time: string,
    open: number,
    close: number,
    high: number,
    low: number
}

export function CandleChart(
    props: {data: CandleDataset[]},
) {
    const candleWidth = 10;
    const spacing = 2;
    const leftMargin = candleWidth * 2;

    const { ref, size } = useCanvasSize();
    
    const touchX = useSharedValue(0);
    const touchY = useSharedValue(0);

    const cameraX = useSharedValue(0);
    const cameraY = useSharedValue(20);
    const scale = useSharedValue(1);
    
    const panStartX = useSharedValue(0);
    const panStartY = useSharedValue(0);
    
    const pinchStartX = useSharedValue(0);
    const pinchStartY = useSharedValue(0);
    const pinchStartScale = useSharedValue(1);

    const screenToWorld = (screenX: number, screenY: number) => {
        'worklet';
        const worldX = (screenX - cameraX.value) / scale.value;
        const worldY = (screenY - cameraY.value) / scale.value;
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
            panStartX.value = cameraX.value;
            panStartY.value = cameraY.value;
        })
        .onUpdate((e) => {
            cameraX.value = panStartX.value + e.translationX;
            cameraY.value = panStartY.value + e.translationY;
        });

    const pinch = Gesture.Pinch()
        .onStart((e) => {
            pinchStartScale.value = scale.value;
            pinchStartX.value = cameraX.value;
            pinchStartY.value = cameraY.value;
        })
        .onUpdate((e) => {
            const newScale = Math.max(0.5, Math.min(5, pinchStartScale.value * e.scale));
            const focalX = e.focalX;
            const focalY = e.focalY;
            const worldX = (focalX - pinchStartX.value) / pinchStartScale.value;
            const worldY = (focalY - pinchStartY.value) / pinchStartScale.value;
            
            scale.value = newScale;
            cameraX.value = focalX - worldX * newScale;
            cameraY.value = focalY - worldY * newScale;
        });

    const gestures = Gesture.Simultaneous(pan, pinch, touch);
    
    const transform = useDerivedValue(() => [
        { translateX: cameraX.value },
        { translateY: cameraY.value },
        { scale: scale.value },
    ]);

    return (
        <View style={styles.container}>
            <ToolBar/>
            <View style={styles.chartContainer}>
                <View style={styles.canvasContainer}>
                    <GestureDetector gesture={gestures}>
                        <Canvas 
                            ref={ref}
                            style={{ width: '100%', height: 400, backgroundColor: '#0B0E14' }}
                        >
                            <Group transform={transform}>
                                {/* Вертикальные линии сетки */}
                                {Array.from({ length: props.data.length }).map((_, i) => (
                                    <Line
                                        key={`v-${i}`}
                                        p1={{ x: i * 35, y: -10000 }}
                                        p2={{ x: i * 35, y: 10000 }}
                                        color="#333"
                                        strokeWidth={0.5}
                                    />
                                ))}
                                
                                {/* Горизонтальные линии сетки */}
                                {Array.from({ length: props.data.length }).map((_, i) => {
                                    const y = i * 35;
                                    return (
                                        <Line
                                            key={`h-${i}`}
                                            p1={{ x: -10000, y: y }}
                                            p2={{ x: 10000, y: y }}
                                            color="#333"
                                            strokeWidth={0.5}
                                        />
                                    );
                                })}

                                {/* Свечи */}
                                <Candles data={props.data}/>
                            </Group>

                            {/* Ценовые метки */}
                            <PriceLabels 
                                data={props.data} 
                                canvasHeight={350}
                                leftMargin={leftMargin}
                            />
                        </Canvas>
                    </GestureDetector>
                </View>
            </View>
        </View>
    );
}
