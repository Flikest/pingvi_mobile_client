import { Canvas, Circle, DashPathEffect, Group, Line, Path, useCanvasRef } from '@shopify/react-native-skia';
import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { getDrawingsStorageKey } from '../../../constants/drawingsStorage';
import { INDICATOR_STYLE } from '../../../constants/indicators';
import { Drawing } from '../../../dto/drawings';
import { CandleDataset } from '../../../dto/dto';
import { useSettings } from '../../../hooks/useSettings';
import { DEFAULT_INDICATOR_OPTIONS } from '../../../utils/indicators';
import { generateHistoricalMockData, generateMockData } from '../../../utils/mockData';
import { ChartType } from '../dropdown/DropdownChartType';
import { CompactEmojiPicker } from '../modals/CompactEmojiPicker';
import { DeleteDrawingModal } from '../modals/DeleteDrawingModal';
import { useChartIndicators } from '../state/chartIndicators';
import { ToolBar, Tools } from '../toolbar/toolbar';
import { getBarInterval, getPriceBounds, timeToBarX } from './chartLayout';
import { Bars } from './chartType/Bars';
import { Candles } from './chartType/Candles';
import { HollowCandles } from './chartType/EmptyCandles';
import { DatesBar } from './datesBar';
import { ChartEmoji } from './drawingEllements/ChartEmoji';
import { ChartText } from './drawingEllements/ChartText';
import { Fibonacci } from './drawingEllements/Fibonacci';
import { LongPosition } from './drawingEllements/LongPosition';
import { TrendLinePreview } from './drawingEllements/TrendLinePreview';
import { XABCD } from './drawingEllements/XABCD';
import { XABCDPreview } from './drawingEllements/XABCDPreview';
import { buildSmoothPath, useDrawing } from './gestures/useDrawing';
import { CanvasTransform, findDrawingAt } from './hitTest';
import { BollingerBands } from './indicators/BB';
import { EmaLine } from './indicators/Ema';
import { RsiPane } from './indicators/RsiPane';
import { VolumePane } from './indicators/VolumePane';
import { OhlcLegend } from './ohlcLegend';
import { TextInputOverlay } from './overlay/textInputOverlay';
import { PriceBar } from './priceBar';
import { PriceCoordinateTransform } from './priceCoordinateTransform';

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
        position: "relative",
    },
    canvasContainer: {
        flex: 1,
        height: "100%",
        overflow: "hidden",
    },
});

interface ChartProps {
    timeframe?: string;
    chartType: string;
    symbol?: string;
    /**
     * Стартовый набор свечей. Используется только при первом рендере
     * (дальше график живёт в собственном состоянии) — так внешние копии
     * данных (например, JSON сообщения в чате) не сбрасывают зум/камеру.
     * Без пропа генерируются мок-свечи.
     */
    data?: CandleDataset[];
    /**
     * История «слева» от первой свечи. Если вернуть пустой массив —
     * график догружает мок-историю сам.
     */
    uponReachingLeftEdge?: () => CandleDataset[];
    /**
     * Уведомление родителя об актуальном наборе свечей графика (включая
     * догруженную слева историю). coin-page использует его, чтобы кнопка
     * «поделиться» и цена в хедере работали с теми же свечами, что график.
     */
    onDataUpdate?: (newData: CandleDataset[]) => void;
}

/** Задержка «зажатия» рисунка перед перетаскиванием (мс). */
const LONG_PRESS_DRAG_MS = 300;

const ChartComponent = (props: ChartProps) => {
    const candleWidth = 10;
    const spacing = 2;
    const bottomPadding = 20;

    const [size, setSize] = React.useState({ width: 400, height: 400 });
    const [cursorVisible, setCursorVisible] = useState(false);

    const [toolBarInstrument, setToolBarInstrument] = useState<Tools>()
    // Рисунки скрыты кнопкой «скрыть объекты рисования» в тулбаре (сами рисунки сохраняются)
    const [drawingsHidden, setDrawingsHidden] = useState(false);

    // Данные графика живут в собственном состоянии компонента: внешние копии
    // (JSON сообщения в чате, chartData coin-page) читаются только при первом
    // рендере и дальше не сбрасывают зум/камеру. Без пропа — лениво генерируем мок.
    const [data, setData] = useState<CandleDataset[]>(() =>
        props.data && props.data.length > 0 ? props.data : generateMockData(60, 100)
    )

    // Удаление рисунков запрещено кнопкой-замком «block objects» в тулбаре
    const [drawingsBlocked, setDrawingsBlocked] = useState(false);
    // Точка (в мировых координатах), куда пользователь хочет добавить текст; null — оверлей скрыт
    const [pendingTextPosition, setPendingTextPosition] = useState<{ x: number; y: number } | null>(null);
    // Точка для вставки смайлика: мировые координаты для рисунка + экранные для якоря пикера
    const [pendingEmojiPosition, setPendingEmojiPosition] = useState<{
        worldX: number;
        worldY: number;
        screenX: number;
        screenY: number;
    } | null>(null);
    // Реф контейнера канваса — для перевода координат тапа (относительно канваса) в экранные (для пикера)
    const canvasAreaRef = useRef<View>(null);

    // Рисунок, выбранный тапом для удаления (модалка подтверждения, как в TradingView)
    const [pendingDeleteDrawing, setPendingDeleteDrawing] = useState<Drawing | null>(null);

    const canvasRef = useCanvasRef();
    const shouldPreservePosition = useRef(false);

    // Глобальное состояние индикаторов (BB, RSI, EMA) — общий zustand-store,
    // который меняется из dropdown'а DropdownIndicators на верхней панели.
    const { indicators } = useChartIndicators();

    // Обёртка для onDataUpdate: newDataset — уже ПОЛНЫЙ (смерженный) набор
    // свечей (догруженная история слева + текущие), а не «прибавка»,
    // поэтому данные просто заменяются целиком.
    const handleDataUpdate = (newDataset: CandleDataset[]) => {
        console.log(`📊 Chart: Updating data, total: ${newDataset.length} candles`);
        shouldPreservePosition.current = true;
        setData(newDataset);
    }

    const onLayout = useCallback((event: any) => {
        const { width, height } = event.nativeEvent.layout;
        if (width > 0 && height > 0) {
            setSize({ width, height });
        }
    }, []);

    const { settings } = useSettings();

    const dataRef = useRef(data);
    useEffect(() => {
        dataRef.current = data;
    }, [data]);

    // Свежий колбэк родителя — обновляется при каждом рендере (а не в deps
    // эффектов), чтобы смена его идентичности не перезапускала уведомление.
    const onDataUpdateRef = useRef(props.onDataUpdate);
    onDataUpdateRef.current = props.onDataUpdate;

    // Родителю нужны актуальные свечи, даже если пользователь ни разу не
    // доскроллил график до левого края: без этого, например, кнопка
    // «поделиться» на coin-page не смогла бы отправить текущий график в чат.
    // ВАЖНО: здесь только уведомление — setState с deps [data] перезапускал
    // бы сам эффект и наматывал новые мок-свечи бесконечным циклом.
    useEffect(() => {
        onDataUpdateRef.current?.(data);
    }, [data]);

    const cameraX = useSharedValue(0);
    const cameraY = useSharedValue(20);

    // Стартовые значения для «тачпадного» управления курсором:
    // курсор смещается на дельту движения пальца, не прыгая к точке касания
    const startCursorX = useSharedValue(0);
    const startCursorY = useSharedValue(0);
    const startPanX = useSharedValue(0);
    const startPanY = useSharedValue(0);

    const scaleX = useSharedValue(1);
    const scaleY = useSharedValue(1);
    
    const panStartX = useSharedValue(0);
    const panStartY = useSharedValue(0);
    
    const pinchStartX = useSharedValue(0);
    const pinchStartY = useSharedValue(0);
    const pinchStartScaleX = useSharedValue(1);
    const pinchStartScaleY = useSharedValue(1);

    // Пинч и пан активируются одновременно (Simultaneous): пока идёт щипок,
    // пан не пишет камеру — иначе оба хендлера каждый кадр тянут cameraX в разные стороны
    const isPinching = useSharedValue(false);
    // Палец остался на экране после пинча: panStart перехватывается заново,
    // чтобы панорамирование продолжилось без рывка к позиции до зума
    const panNeedsReanchor = useSharedValue(false);
    // Число пальцев в активном пане: при его смене (палец приложен/оторван)
    // RNGH пересчитывает точку отсчёта translationX/Y на оставшийся палец/центр —
    // без перехвата это давало рывок графика в момент отпускания пальцев
    const panPointerCount = useSharedValue(1);

    const isLoadingMore = useSharedValue(false);
    const leftmostBarX = useSharedValue(0);

    const cursorX = useSharedValue<number>(0);
    const cursorY = useSharedValue<number>(0);

    // --- Перетаскивание нарисованных элементов (зажать → вести пальцем) ---
    // Live-смещение в МИРОВЫХ координатах: Skia читает его на UI-потоке, поэтому во
    // время drag нет ре-рендеров Chart, а новые координаты применяются один раз
    // при отпускании (см. finishDrawingDrag).
    const dragOffsetX = useSharedValue(0);
    const dragOffsetY = useSharedValue(0);
    // translationX/Y в момент захвата рисунка: dragOffset считается как ДЕЛЬТА
    // от этой точки — иначе в него попало бы и панорирование, шедшее до
    // срабатывания long press, и рисунок «телепортировался» бы при отпускании
    const dragStartTranslationX = useSharedValue(0);
    const dragStartTranslationY = useSharedValue(0);
    // true, пока тянут рисунок: график и курсор в это время не двигаются
    const dragActive = useSharedValue(false);
    // Смещение пальца, «съеденное» перетаскиванием: по нему панорамирование
    // продолжается без скачка после отпускания
    const frozenPanTranslationX = useSharedValue(0);
    const frozenPanTranslationY = useSharedValue(0);
    // Трансформация обёртки Skia для перетаскиваемого рисунка
    const dragTransform = useDerivedValue(() => [
        { translateX: dragOffsetX.value },
        { translateY: dragOffsetY.value },
    ]);
    // Рисунок, который тянут прямо сейчас (смещается только он)
    const [draggedDrawing, setDraggedDrawing] = useState<Drawing | null>(null);
    const draggedDrawingRef = useRef<Drawing | null>(null);

    // Ключ локального хранилища рисунков: своя пара + таймфрейм = свой набор.
    // Без symbol персистентность отключена (одноразовый график/превью).
    const drawingsStorageKey = props.symbol
        ? getDrawingsStorageKey(props.symbol, props.timeframe ?? '1d')
        : undefined;

    // Используем хук для рисования
    const { drawingState, startDrawing, updateDrawing, endDrawing, completeTrendLine, completeFibonacci, completePositionLength, addXABCDPoint, addTextDrawing, addEmojiDrawing, removeDrawing, moveDrawing, clearDrawings } = useDrawing({ storageKey: drawingsStorageKey });

    // Функция преобразования экранных координат в мировые.
    // cameraX/scaleX/… — reanimated shared values: их ссылки стабильны между
    // рендерами, а .value читается внутри worklet при каждом вызове.
    // (Раньше deps были [screenX, screenY] — ссылки на параметры самой функции:
    //  в RN это несуществующие глобалы, и Hermes падал с ReferenceError.)
    const screenToWorld = useCallback((screenX: number, screenY: number) => {
        'worklet';
        const worldX = (screenX - cameraX.value) / scaleX.value;
        const worldY = (screenY - cameraY.value) / scaleY.value;
        return { x: worldX, y: worldY };
    }, [cameraX, cameraY, scaleX, scaleY]);

    // Обработчик рисования кистью
    const panDrawingGesture = Gesture.Pan()
        .enabled(toolBarInstrument === Tools.brush)
        .runOnJS(true)
        .onBegin(({ x, y }) => {
            if (toolBarInstrument === Tools.brush) {
                const worldPos = screenToWorld(x, y);
                console.log('🖌️ Start drawing at:', worldPos.x, worldPos.y);
                startDrawing(worldPos.x, worldPos.y, toolBarInstrument);
            }
        })
        .onUpdate(({ x, y }) => {
            if (toolBarInstrument === Tools.brush) {
                const worldPos = screenToWorld(x, y);
                // Только буферизация точки — живой путь собирает rAF-цикл кисти
                updateDrawing(worldPos.x, worldPos.y, toolBarInstrument);
            }
        })
        .onEnd(() => {
            if (toolBarInstrument === Tools.brush) {
                console.log('🖌️ End drawing');
                const drawing = endDrawing(toolBarInstrument);
                if (drawing) {
                    console.log('✅ Drawing completed:', drawing.coordinates.length, 'points');
                }
            }
        });

    // Обработчик для линии тренда (два клика)
    const trendLineTapGesture = Gesture.Tap()
    .enabled(toolBarInstrument === Tools.line)
    .numberOfTaps(1)
    .runOnJS(true)
    .onEnd(({ x, y }) => {
        if (toolBarInstrument === Tools.line) {
            let worldPos;
            
            // Если курсор видим и активен, используем его позицию
            if (cursorVisible && cursorX.value !== 0 && cursorY.value !== 0) {
                worldPos = { x: cursorX.value, y: cursorY.value };
                console.log('📏 Trend line using cursor position:', worldPos.x, worldPos.y);
            } else {
                // Иначе используем позицию клика
                worldPos = screenToWorld(x, y);
                console.log('📏 Trend line tap at:', worldPos.x, worldPos.y);
            }
            
            // Проверяем, есть ли уже начатая линия
            if (drawingState.tempPoint) {
                // Завершаем линию вторым кликом
                console.log('📏 Completing trend line');
                const drawing = completeTrendLine(worldPos.x, worldPos.y);
                if (drawing) {
                    console.log('✅ Trend line completed:', drawing.coordinates);
                }
                canvasRef.current?.redraw();
            } else {
                // Начинаем линию первым кликом
                console.log('📏 Starting trend line');
                startDrawing(worldPos.x, worldPos.y, toolBarInstrument);
                canvasRef.current?.redraw();
            }
        }
    });

    // Обработчик для паттерна XABCD (5 кликов)
    const xabcdTapGesture = Gesture.Tap()
    .enabled(toolBarInstrument === Tools.XABCD)
    .numberOfTaps(1)
    .runOnJS(true)
    .onEnd(({ x, y }) => {
        if (toolBarInstrument === Tools.XABCD) {
            let worldPos;
            
            // Если курсор видим и активен, используем его позицию
            if (cursorVisible && cursorX.value !== 0 && cursorY.value !== 0) {
                worldPos = { x: cursorX.value, y: cursorY.value };
                console.log('🔺 XABCD using cursor position:', worldPos.x, worldPos.y);
            } else {
                // Иначе используем позицию клика
                worldPos = screenToWorld(x, y);
                console.log('🔺 XABCD tap at:', worldPos.x, worldPos.y);
            }
            
            // Проверяем, есть ли уже начатый паттерн
            if (drawingState.tempPoint) {
                // Добавляем точку к паттерну
                console.log('🔺 Adding point to XABCD pattern');
                const drawing = addXABCDPoint(worldPos.x, worldPos.y);
                if (drawing) {
                    console.log('✅ XABCD pattern completed with 5 points');
                }
                canvasRef.current?.redraw();
            } else {
                // Начинаем паттерн первым кликом
                console.log('🔺 Starting XABCD pattern');
                startDrawing(worldPos.x, worldPos.y, toolBarInstrument);
                canvasRef.current?.redraw();
            }
        }
    });

    // Обработчик для уровней Фибоначчи (два клика)
    const fibonacciTapGesture = Gesture.Tap()
    .enabled(toolBarInstrument === Tools.fibonacci)
    .numberOfTaps(1)
    .runOnJS(true)
    .onEnd(({ x, y }) => {
        if (toolBarInstrument === Tools.fibonacci) {
            let worldPos;

            // Если курсор видим и активен, используем его позицию
            if (cursorVisible && cursorX.value !== 0 && cursorY.value !== 0) {
                worldPos = { x: cursorX.value, y: cursorY.value };
                console.log('📐 Fibonacci using cursor position:', worldPos.x, worldPos.y);
            } else {
                // Иначе используем позицию клика
                worldPos = screenToWorld(x, y);
                console.log('📐 Fibonacci tap at:', worldPos.x, worldPos.y);
            }

            // Проверяем, есть ли уже начатый рисунок
            if (drawingState.tempPoint) {
                // Завершаем рисунок вторым кликом
                console.log('📐 Completing fibonacci');
                const drawing = completeFibonacci(worldPos.x, worldPos.y);
                if (drawing) {
                    console.log('✅ Fibonacci completed:', drawing.coordinates);
                }
                canvasRef.current?.redraw();
            } else {
                // Начинаем рисунок первым кликом
                console.log('📐 Starting fibonacci');
                startDrawing(worldPos.x, worldPos.y, toolBarInstrument);
                canvasRef.current?.redraw();
            }
        }
    });

    // Обработчик для «длинной позиции» (два клика: entry → take-profit)
    const longPositionTapGesture = Gesture.Tap()
        .enabled(toolBarInstrument === Tools["long position"])
        .numberOfTaps(1)
        .runOnJS(true)
        .onEnd(({ x, y }) => {
            if (toolBarInstrument === Tools["long position"]) {
                let worldPos;

                // Если курсор видим и активен, используем его позицию
                if (cursorVisible && cursorX.value !== 0 && cursorY.value !== 0) {
                    worldPos = { x: cursorX.value, y: cursorY.value };
                    console.log('📈 Long position using cursor position:', worldPos.x, worldPos.y);
                } else {
                    // Иначе используем позицию клика
                    worldPos = screenToWorld(x, y);
                    console.log('📈 Long position tap at:', worldPos.x, worldPos.y);
                }

                // Проверяем, есть ли уже начатая полоса (первый клик → вторая точка завершает)
                if (drawingState.tempPoint) {
                    console.log('📈 Completing long position');
                    const drawing = completePositionLength(worldPos.x, worldPos.y);
                    if (drawing) {
                        console.log('✅ Long position completed:', drawing.coordinates);
                    }
                    canvasRef.current?.redraw();
                } else {
                    // Начинаем полосу первым кликом
                    console.log('📈 Starting long position');
                    startDrawing(worldPos.x, worldPos.y, toolBarInstrument);
                    canvasRef.current?.redraw();
                }
            }
        });

    // Обработчик для текста (один клик — открывает оверлей ввода текста)
    const textTapGesture = Gesture.Tap()
        .enabled(toolBarInstrument === Tools.text)
        .numberOfTaps(1)
        .runOnJS(true)
        .onEnd(({ x, y }) => {
            if (toolBarInstrument === Tools.text) {
                let worldPos;

                // Если курсор видим и активен, используем его позицию
                if (cursorVisible && cursorX.value !== 0 && cursorY.value !== 0) {
                    worldPos = { x: cursorX.value, y: cursorY.value };
                    console.log('🔤 Text using cursor position:', worldPos.x, worldPos.y);
                } else {
                    worldPos = screenToWorld(x, y);
                    console.log('🔤 Text tap at:', worldPos.x, worldPos.y);
                }

                setPendingTextPosition({ x: worldPos.x, y: worldPos.y });
            }
        });

    // Обработчик для смайликов (один клик — открывает пикер эмодзи рядом с местом тапа)
    const smileTapGesture = Gesture.Tap()
        .enabled(toolBarInstrument === Tools.smiles)
        .numberOfTaps(1)
        .runOnJS(true)
        .onEnd(({ x, y }) => {
            if (toolBarInstrument === Tools.smiles) {
                let worldPos;

                // Если курсор видим и активен, используем его позицию
                if (cursorVisible && cursorX.value !== 0 && cursorY.value !== 0) {
                    worldPos = { x: cursorX.value, y: cursorY.value };
                    console.log('😀 Smile using cursor position:', worldPos.x, worldPos.y);
                } else {
                    worldPos = screenToWorld(x, y);
                    console.log('😀 Smile tap at:', worldPos.x, worldPos.y);
                }

                // Переводим координаты тапа (относительно канваса) в экранные для якоря пикера
                if (canvasAreaRef.current) {
                    canvasAreaRef.current.measureInWindow((pageX: number, pageY: number) => {
                        setPendingEmojiPosition({
                            worldX: worldPos.x,
                            worldY: worldPos.y,
                            screenX: pageX + x,
                            screenY: pageY + y,
                        });
                    });
                } else {
                    setPendingEmojiPosition({
                        worldX: worldPos.x,
                        worldY: worldPos.y,
                        screenX: x,
                        screenY: y,
                    });
                }
            }
        });

    // Завершение перетаскивания: применяем live-смещение к координатам рисунка одной
    // операцией. Заморозка графика снимается, а накопленное смещение пальца учитывается
    // в panStart, чтобы панорамирование продолжилось без скачка. Live-смещение
    // сбрасывается уже ПОСЛЕ применения координат (см. useEffect ниже) — иначе
    // элемент на кадр «прыгнул» бы обратно на исходное место.
    const finishDrawingDrag = useCallback(() => {
        const target = draggedDrawingRef.current;
        const dx = dragOffsetX.value;
        const dy = dragOffsetY.value;

        dragActive.value = false;
        panStartX.value = cameraX.value - frozenPanTranslationX.value;
        panStartY.value = cameraY.value - frozenPanTranslationY.value;

        draggedDrawingRef.current = null;
        setDraggedDrawing(null);

        if (target !== null && (dx !== 0 || dy !== 0)) {
            console.log('✋ Move drawing:', target.type, dx, dy);
            moveDrawing(target, dx, dy);
        }

        canvasRef.current?.redraw();
    }, [moveDrawing, panStartX, panStartY, cameraX, cameraY, dragOffsetX, dragOffsetY, dragActive, frozenPanTranslationX, frozenPanTranslationY]);

    // Перетаскивание нарисованного элемента: зажать элемент (long press) → вести пальцем.
    // Жест доступен только в нейтральном режиме (инструмент не выбран, рисунки видны и не
    // заблокированы). Если в момент активации палец не на рисунке — ничего не делаем,
    // и график панорамируется/зумится как обычно.
    const dragDrawingGesture = Gesture.Pan()
        .enabled(toolBarInstrument === undefined && !drawingsHidden && !drawingsBlocked)
        .activateAfterLongPress(LONG_PRESS_DRAG_MS)
        .runOnJS(true)
        .onStart((e) => {
            const transform: CanvasTransform = {
                cameraX: cameraX.value,
                cameraY: cameraY.value,
                scaleX: scaleX.value,
                scaleY: scaleY.value,
                canvasWidth: size.width,
            };

            // onStart срабатывает только после зажатия (до него палец не двигался),
            // поэтому позиция = точка касания: если рисунка под пальцем нет — ничего
            // не делаем и не мешаем графику панорамироваться/зумиться
            const hit = findDrawingAt({ x: e.x, y: e.y }, drawingState.drawings, transform);
            if (!hit) {
                return;
            }

            console.log('✋ Start dragging drawing:', hit.type);
            draggedDrawingRef.current = hit;
            dragActive.value = true;
            frozenPanTranslationX.value = 0;
            frozenPanTranslationY.value = 0;
            dragStartTranslationX.value = e.translationX;
            dragStartTranslationY.value = e.translationY;
            dragOffsetX.value = 0;
            dragOffsetY.value = 0;
            setDraggedDrawing(hit);
        })
        .onUpdate((e) => {
            if (!dragActive.value) {
                return;
            }

            // Смещение в мировых координатах: на экране оно равно движению пальца
            // ОТ МОМЕНТА ЗАХВАТА — translationX/Y включают и панорирование до
            // long press, без дельты рисунок дёргался бы на всю дистанцию пана
            dragOffsetX.value = (e.translationX - dragStartTranslationX.value) / scaleX.value;
            dragOffsetY.value = (e.translationY - dragStartTranslationY.value) / scaleY.value;
        })
        .onFinalize(() => {
            // onFinalize вызывается и при отмене жеста — состояние не должно «залипнуть»
            if (dragActive.value) {
                finishDrawingDrag();
            }
        });

    // Тап по уже нарисованному элементу (когда инструмент рисования НЕ выбран):
    // если тап попал в элемент — открываем модалку с предложением удалить его.
    // Удаление тапом отключено, пока рисунки скрыты (нельзя удалить невидимое) или
    // пока объекты заблокированы замком в тулбаре — тогда тап не делает ничего.
    const deleteDrawingTapGesture = Gesture.Tap()
        .enabled(toolBarInstrument === undefined && !drawingsHidden && !drawingsBlocked)
        // Зажатие перехватывает перетаскивание — тогда тап-удаление не срабатывает
        .requireExternalGestureToFail(dragDrawingGesture)
        .numberOfTaps(1)
        .runOnJS(true)
        .onEnd(({ x, y }) => {
            const transform: CanvasTransform = {
                cameraX: cameraX.value,
                cameraY: cameraY.value,
                scaleX: scaleX.value,
                scaleY: scaleY.value,
                canvasWidth: size.width,
            };

            const hit = findDrawingAt({ x, y }, drawingState.drawings, transform);
            if (hit) {
                setPendingDeleteDrawing(hit);
            }
        });

    // Фибоначчи и «длинная позиция» завершаются вторым ТАПОМ (как XABCD и линия тренда) —
    // drag-жесты предпросмотра/завершения удалены; плавное следование за курсором
    // обеспечивают компоненты Fibonacci и LongPosition через shared values (p2X/p2Y).

    // Линия тренда завершается вторым ТАПОМ (как XABCD) — drag-жест завершения
    // по отпусканию удалён; плавный предпросмотр обеспечивает TrendLinePreview
    // через shared values позиции курсора.

    const cursorTransform = useDerivedValue(() => [
        { translateX: cameraX.value },
        { translateY: cameraY.value },
        { scaleX: scaleX.value },
        { scaleY: scaleY.value },
    ]);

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

    const cursorOpacity = useDerivedValue(() => {
        'worklet';
        return cursorVisible ? 1 : 0;
    });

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
    // Границы цен, по которым вычислен текущий cameraY — чтобы при их
    // расширении (загрузка истории) сохранять видимую цену в центре экрана
    const cameraBoundsRef = useRef<{ min: number; max: number } | null>(null);

    const timeOrigin = useMemo(() => {
        if (timeOriginRef.current === null && data.length > 0) {
            timeOriginRef.current = data[0].time;
        }
        return timeOriginRef.current ?? data[0]?.time ?? 0;
    }, [data]);

    const barInterval = useMemo(() => getBarInterval(data), [data]);
    const barStep = candleWidth + spacing;

    const rawPriceBounds = useMemo(() => getPriceBounds(data), [data]);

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

    const chartLayoutProps = useMemo(() => ({
        timeOrigin,
        barInterval,
        priceMin: min,
        priceMax: max,
    }), [timeOrigin, barInterval, min, max]);

    const timeframe = props.timeframe ?? '1m';

    const moveToLastCandle = useCallback(() => {
        if (data.length === 0 || size.width === 0 || size.height === 0) return;

        // cameraY вычисляется ниже по текущим границам цен — запоминаем их
        cameraBoundsRef.current = { min, max };

        const lastCandle = data[data.length - 1];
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
    }, [data, size.width, size.height, timeOrigin, barInterval, barStep, min, max]);

    const adjustCameraForNewData = useCallback(() => {
        if (data.length === 0 || size.width === 0 || size.height === 0) return;

        // X: при подгрузке истории мировые координаты существующих свечей не
        // меняются (timeOrigin закреплён рефом), поэтому cameraX не трогаем.
        // Прежний «snap» к границе свечи строго УМЕНЬШАЛ cameraX на каждом вызове
        // и каждый раз двигал график влево — отсюда ощущение постоянного
        // утягивания панорамирования в левую сторону.

        // Y: если при загрузке истории расширился ценовой диапазон —
        // сохраняем цену в центре экрана, чтобы картинка не прыгала вертикально.
        const prevBounds = cameraBoundsRef.current;
        if (prevBounds && (prevBounds.min !== min || prevBounds.max !== max)) {
            const height = size.height;
            const oldTransform = new PriceCoordinateTransform(prevBounds.min, prevBounds.max, height);
            const newTransform = new PriceCoordinateTransform(min, max, height);

            const worldYCenter = (height / 2 - cameraY.value) / scaleY.value;
            const centerPrice = oldTransform.yToPrice(worldYCenter);
            cameraY.value = height / 2 - newTransform.priceToY(centerPrice) * scaleY.value;
        }
        cameraBoundsRef.current = { min, max };
    }, [data, size.width, size.height, min, max, cameraY, scaleY]);

    useEffect(() => {
        if (data.length > 0 && size.width > 0 && size.height > 0) {
            if (shouldPreservePosition.current) {
                adjustCameraForNewData();
                shouldPreservePosition.current = false;
            } else {
                moveToLastCandle();
            }
        }
    }, [data, size.width, size.height, moveToLastCandle, adjustCameraForNewData]);

    useLayoutEffect(() => {
        if (data.length > 0) {
            leftmostBarX.value = timeToBarX(data[0].time, timeOrigin, barInterval, barStep);
        }
    }, [data, timeOrigin, barInterval, barStep]);

    const loadMoreDataJS = useCallback(() => {
        if (isLoadingMore.value) return;
        
        isLoadingMore.value = true;

        try {
            // Локальный мок-исторический источник. Не читаем внешнего
            // владельца (uponReachingLeftEdgeRef), иначе второй раз набор
            // начинается от старых внешних данных, и камера едет вперёд.
            if (dataRef.current.length === 0) {
                isLoadingMore.value = false;
                return;
            }

            const firstCandle = dataRef.current[0];
            let interval = 60;
            if (dataRef.current.length > 1) {
                const diff = dataRef.current[1].time - firstCandle.time;
                if (diff > 0) {
                    interval = diff;
                }
            }

            const newData = generateHistoricalMockData(
                firstCandle.time,
                interval,
                50,
                firstCandle.close,
            );
            
            console.log(`📊 Chart: Loaded ${newData.length} new candles from local dataRef`);
            
            if (newData && newData.length > 0) {
                // Вся новая история строго старше текущей первой свечи
                // (generateHistoricalMockData считает от её времени), поэтому
                // приклеиваем её слева и сохраняем все текущие свечи.
                // Прежняя логика с keptLeftMost всегда находила undefined
                // (ни одна текущая свеча не старше начала новой истории)
                // и подгрузка молча отбрасывалась.
                const firstNewTime = newData[0].time;
                const kept = dataRef.current.filter((c) => c.time >= firstNewTime);
                const merged = [...newData, ...kept];
                // При prepend границы цен нужно расширять, а не сбрасывать —
                // иначе камера прыгает при загрузке истории.
                isPrependRef.current = true;
                handleDataUpdate(merged);
            }
        } catch (error) {
            console.error('Chart: Error loading data:', error);
        } finally {
            setTimeout(() => {
                isLoadingMore.value = false;
            }, 200);
        }
    }, [handleDataUpdate]);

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

    // Курсор управляется как тачпад: смещается на дельту движения пальца,
    // не прыгая к точке касания. Все инструменты рисования используют
    // позицию курсора, поэтому отрисовка следует за пальцем.
    const cursorGesture = Gesture.Pan()
    .onStart((e) => {
        'worklet';
        if (cursorVisible && !dragActive.value) {
            const worldPos = screenToWorld(e.x, e.y);
            startCursorX.value = cursorX.value;
            startCursorY.value = cursorY.value;
            startPanX.value = worldPos.x;
            startPanY.value = worldPos.y;
        }
    })
    .onUpdate((e) => {
        'worklet';
        if (cursorVisible && !dragActive.value) {
            const worldPos = screenToWorld(e.x, e.y);
            const deltaX = worldPos.x - startPanX.value;
            const deltaY = worldPos.y - startPanY.value;

            cursorX.value = startCursorX.value + deltaX;
            cursorY.value = startCursorY.value + deltaY;
        }
    });



    const tapGesture = Gesture.Tap()
        .onEnd((e) => {
            'worklet';
            
        });

    const panGesture = Gesture.Pan()
        .enabled(toolBarInstrument !== Tools.brush && toolBarInstrument !== Tools.line && toolBarInstrument !== Tools.fibonacci && toolBarInstrument !== Tools.text && toolBarInstrument !== Tools.smiles && toolBarInstrument !== Tools["long position"])
        .onStart((e) => {
            "worklet"
            if (cursorVisible) {
                return;
            }
            panStartX.value = cameraX.value;
            panStartY.value = cameraY.value;
            panPointerCount.value = e.numberOfPointers;
            panNeedsReanchor.value = false;
        })
        .onUpdate((e) => {
            "worklet"
            if (cursorVisible) {
                return;
            }
            if (e.numberOfPointers !== panPointerCount.value) {
                // Палец приложен или оторван: translationX/Y отсчитываются от новой
                // «точки привязки» — перехватываем старт от ТЕКУЩЕЙ камеры, чтобы
                // смена якоря поглотилась и график не дёрнулся при отпускании
                panPointerCount.value = e.numberOfPointers;
                panStartX.value = cameraX.value - e.translationX;
                panStartY.value = cameraY.value - e.translationY;
                panNeedsReanchor.value = false;
            }
            if (isPinching.value) {
                // Щипок главнее пана: пока два пальца — камеру держит pinch,
                // иначе хендлеры дергают cameraX в разные стороны
                panNeedsReanchor.value = true;
                return;
            }
            if (panNeedsReanchor.value) {
                // Пинч закончился, а палец ещё внизе: перехватываем старт от
                // ТЕКУЩЕЙ камеры, чтобы продолжить без отскока к до-зум позиции
                panStartX.value = cameraX.value - e.translationX;
                panStartY.value = cameraY.value - e.translationY;
                panNeedsReanchor.value = false;
            }
            if (dragActive.value) {
                // Тянут рисунок: график стоит, но смещение пальца запоминаем, чтобы
                // после отпускания панорамирование продолжилось без скачка
                frozenPanTranslationX.value = e.translationX;
                frozenPanTranslationY.value = e.translationY;
                return;
            }
            cameraX.value = panStartX.value + e.translationX;
            cameraY.value = panStartY.value + e.translationY;
        });

    const pinchGesture = Gesture.Pinch()
        .onStart((e) => {
            "worklet";
            isPinching.value = true;
            // Якорь пинча запоминаем ВСЕГДА, даже если сейчас жест игнорируется
            // (курсор или захват рисунка): если игнорирование снимется во время
            // пинча, обновления пойдут от корректной точки, а не от pinchStart
            // прошлого зума — иначе камера дёрнулась бы в неизвестную сторону
            pinchStartScaleX.value = scaleX.value;
            pinchStartScaleY.value = scaleY.value;
            pinchStartX.value = cameraX.value;
            pinchStartY.value = cameraY.value;
        })
        .onUpdate((e) => {
            "worklet";
            if (cursorVisible || dragActive.value) {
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
        })
        .onFinalize(() => {
            "worklet";
            isPinching.value = false;
        });

    const composedGesture = useMemo(() => 
        Gesture.Simultaneous(
            panGesture,
            dragDrawingGesture,
            pinchGesture,
            tapGesture,
            cursorGesture,
            panDrawingGesture,
            trendLineTapGesture,
            xabcdTapGesture,
            fibonacciTapGesture,
            longPositionTapGesture,
            textTapGesture,
            smileTapGesture,
            deleteDrawingTapGesture
        ), [panGesture, dragDrawingGesture, pinchGesture, tapGesture, cursorGesture, panDrawingGesture, trendLineTapGesture, xabcdTapGesture, fibonacciTapGesture, longPositionTapGesture, textTapGesture, smileTapGesture, deleteDrawingTapGesture]
    );

    
    const transformCandles = useDerivedValue(() => [
        { translateX: cameraX.value },
        { translateY: cameraY.value },
        { scaleY: scaleY.value },
        { scaleX: scaleX.value },
    ]);

    // Преобразование цены в мировую Y-координату для индикаторов (Bollinger Bands).
    // Индикаторы рисуются внутри <Group transform={transformCandles}>, поэтому
    // камеру/масштаб применяет сама группа — как и для свечей (CandlesticBuilder),
    // здесь остаётся только отображение цены в координату канваса.
    const priceToWorldY = useCallback((price: number) => {
        const transform = new PriceCoordinateTransform(min, max, size.height);
        return transform.priceToY(price);
    }, [min, max, size.height]);


    // Позиции подписей — в мировых координатах: группа двигает их translate+scale
    // на UI-потоке, поэтому цены/даты идут «единым целым» со свечами, кадр в кадр,
    // без задержек JS. Рост глифов компенсируется внутри баров вложенными
    // counter-группами (см. priceBar/datesBar) — кегль подписей постоянный.
    const transformPrice = useDerivedValue(() => [
        { translateY: cameraY.value },
        { scaleY: scaleY.value },
    ]);

    const transformDates = useDerivedValue(() => [
        { translateX: cameraX.value },
        { scaleX: scaleX.value },
    ]);

    const renderChart = useCallback((type: string) => {
        switch (type) {
            case "japanese_candles":
                return (
                    <Candles 
                        key="candles"
                        data={data}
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
                        data={data} 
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
                        data={data}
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
    }, [data, size.height, size.width, settings.bullishBarColor, settings.bearishBarColor, chartLayoutProps]);

    const memoizedData = useMemo(() => {
        return data;
    }, [data.length, data[data.length - 1]?.time]);

    // Включение/выключение курсора с инициализацией позиции в центре канваса
    const setCursorEnabled = useCallback((newState: boolean) => {
        setCursorVisible(newState);

        if (newState) {
            if (cursorX.value === 0 && cursorY.value === 0 && size.width > 0 && size.height > 0) {
                const centerWorld = screenToWorld(size.width / 2, size.height / 2);
                cursorX.value = centerWorld.x;
                cursorY.value = centerWorld.y;
            }
        }
    }, [size.width, size.height, screenToWorld]);

    const toggleCursor = useCallback(() => {
        // Кисть работает по координатам касания, курсор ей не нужен:
        // при выбранной кисти курсор не включается (только принудительно скрывается)
        if (toolBarInstrument === Tools.brush) {
            setCursorEnabled(false);
            return;
        }
        setCursorEnabled(!cursorVisible);
    }, [cursorVisible, toolBarInstrument, setCursorEnabled]);

    // Кнопка «Удалить» в тулбаре — это действие, а не режим: она удаляет ВСЕ
    // нарисованные элементы (линии тренда, фибоначчи, XABCD, длинные позиции,
    // текст, смайлики и штрихи кисти). Незавершённый рисунок отбрасывается,
    // активный инструмент и курсор выключаются.
    const clearAllDrawings = useCallback(() => {
        // Пока объекты заблокированы замком, кнопка «удалить всё» ничего не делает
        if (drawingsBlocked) {
            return;
        }

        clearDrawings();
        // Закрываем оверлеи ввода: незавершённый текст/смайлик и модалку удаления
        setPendingTextPosition(null);
        setPendingEmojiPosition(null);
        setPendingDeleteDrawing(null);
        // Возвращаем тулбар в нейтральное состояние (инструмент не выбран)
        setToolBarInstrument(undefined);
        setCursorEnabled(false);
        // Скрывать больше нечего — сбрасываем флаг видимости рисунков
        setDrawingsHidden(false);
        // Гарантированно перерисовываем Skia-канвас после массового удаления
        canvasRef.current?.redraw();
    }, [clearDrawings, setCursorEnabled, drawingsBlocked]);

    // Кнопка «Скрыть объекты рисования» в тулбаре — тоже действие, а не режим:
    // она переключает видимость ВСЕХ нарисованных элементов (линии тренда, фибоначчи,
    // XABCD, длинные позиции, текст, смайлики и штрихи кисти), но не удаляет их.
    // При скрытии активный инструмент и незавершённый рисунок сбрасываются, чтобы
    // нельзя было рисовать «вслепую» под невидимым слоем.
    const toggleDrawingsVisibility = useCallback(() => {
        const nextHidden = !drawingsHidden;
        setDrawingsHidden(nextHidden);

        if (nextHidden) {
            if (drawingState.tempPoint && toolBarInstrument !== undefined) {
                endDrawing(toolBarInstrument);
            }
            setToolBarInstrument(undefined);
            setCursorEnabled(false);
            // Закрываем оверлеи ввода (текст/смайлик) и модалку удаления
            setPendingTextPosition(null);
            setPendingEmojiPosition(null);
            setPendingDeleteDrawing(null);
        }

        // Гарантированно перерисовываем Skia-канвас после переключения видимости
        canvasRef.current?.redraw();
    }, [drawingsHidden, drawingState.tempPoint, toolBarInstrument, endDrawing, setCursorEnabled]);

    // Кнопка-замок «Блокировать объекты» в тулбаре — тоже действие, а не режим:
    // она запрещает УДАЛЕНИЕ нарисованных элементов (тап по элементу и кнопку
    // «удалить всё»). Сами рисунки остаются, создавать новые можно как обычно.
    const toggleDrawingsBlock = useCallback(() => {
        const nextBlocked = !drawingsBlocked;
        setDrawingsBlocked(nextBlocked);

        if (nextBlocked) {
            // Модалка удаления, открытая до блокировки, закрывается без удаления
            setPendingDeleteDrawing(null);
        }
    }, [drawingsBlocked]);

    // При выборе ЛЮБОГО инструмента, кроме кисти, курсор включается автоматически
    // (все отрисовки привязаны к курсору, а курсор — к движению пальца),
    // при сбросе инструмента — выключается (возврат к панорамированию графика).
    // Кисть рисует по координатам касания — курсор при выборе brush не появляется.
    // Незавершённый рисунок при смене инструмента отменяется.
    const handleToolBarInstrumentChange = useCallback((tool: Tools | undefined) => {
        // Кнопка удаления не становится активным инструментом — сразу чистим холст
        if (tool === Tools["delete"]) {
            clearAllDrawings();
            return;
        }

        // Кнопка скрытия рисунков — тоже действие: переключает их видимость
        if (tool === Tools["hide drawing objects"]) {
            toggleDrawingsVisibility();
            return;
        }

        // Кнопка-замок — тоже действие: запрещает удаление нарисованных элементов
        if (tool === Tools["block objects"]) {
            toggleDrawingsBlock();
            return;
        }

        // Выбор инструмента рисования при скрытых рисунках возвращает их видимость,
        // иначе новый элемент был бы нарисован «вслепую» и остался невидимым
        if (tool !== undefined && drawingsHidden) {
            setDrawingsHidden(false);
        }

        if (drawingState.tempPoint && toolBarInstrument !== undefined) {
            endDrawing(toolBarInstrument);
        }
        setToolBarInstrument(tool);
        // Кисть — исключение: она не использует курсор, поэтому при выборе
        // brush курсор скрывается, а не включается
        setCursorEnabled(tool !== undefined && tool !== Tools.brush);
    }, [toolBarInstrument, drawingsHidden, drawingState.tempPoint, endDrawing, setCursorEnabled, clearAllDrawings, toggleDrawingsVisibility, toggleDrawingsBlock]);

    // Подтверждение ввода текста: создаёт рисунок "text" в выбранной точке
    const confirmText = useCallback((text: string) => {
        if (pendingTextPosition) {
            const trimmed = text.trim();
            if (trimmed.length > 0) {
                console.log('🔤 Adding text:', trimmed);
                addTextDrawing(pendingTextPosition.x, pendingTextPosition.y, trimmed);
                canvasRef.current?.redraw();
            }
        }
        setPendingTextPosition(null);
    }, [pendingTextPosition, addTextDrawing]);

    // Подтверждение выбора смайлика из пикера: создаёт рисунок "smile" в выбранной точке
    const confirmEmoji = useCallback((emoji: string) => {
        if (pendingEmojiPosition && emoji.trim().length > 0) {

            addEmojiDrawing(pendingEmojiPosition.worldX, pendingEmojiPosition.worldY, emoji);
            canvasRef.current?.redraw();

        }
        setPendingEmojiPosition(null);
    }, [pendingEmojiPosition, addEmojiDrawing]);

    const datesBarComponent = useMemo(() => (
        <DatesBar 
            data={memoizedData}
            canvasWidth={size.width} 
            canvasHeight={size.height} 
            candleWidth={candleWidth} 
            spacing={props.chartType === ChartType.BARS ? spacing+5 : spacing} 
            chartHeight={size.height} 
            bottomPadding={bottomPadding} 
            timeframe={timeframe}
            scaleX={scaleX}
            timeOrigin={timeOrigin}
            barInterval={barInterval}
        />
    ), [memoizedData, size.width, size.height, timeframe, scaleX, timeOrigin, barInterval, props.chartType]);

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

    const cursorComponent = useMemo(() => (
        <Group transform={cursorTransform}>
            <Line
                p1={verticalLineStart}
                p2={verticalLineEnd}
                color="#99a1b3"
                strokeWidth={1}
                opacity={cursorOpacity}
            >
                <DashPathEffect intervals={[8, 8]}/>
            </Line>

            <Line
                p1={horizontalLineStart}
                p2={horizontalLineEnd}
                color="#99a1b3"
                strokeWidth={1}
                opacity={cursorOpacity}
            >
                <DashPathEffect intervals={[8, 8]}/>
            </Line>

        </Group>
    ), [cursorTransform, verticalLineStart, verticalLineEnd, horizontalLineStart, horizontalLineEnd, 
        cursorX, cursorY, cursorOpacity, cursorGlowOpacity1, cursorGlowOpacity2]);

    // Brush-рисунки: индекс SkPath в paths совпадает с индексом brush-рисунка
    // (см. removeDrawing/moveDrawing), поэтому нужен для выбора перетаскиваемого штриха
    const brushDrawings = useMemo(
        () => drawingState.drawings.filter(d => d.type === "brush"),
        [drawingState.drawings]
    );

    // Обёртка элемента для перетаскивания: у рисунка, который тянут, появляется
    // live-смещение (dragTransform — SharedValue, Skia читает его на UI-потоке),
    // остальные рендерятся как раньше. key задаётся обёртке: она корневой элемент списка.
    const wrapDraggable = (drawing: Drawing | null | undefined, key: string, node: React.ReactNode) => (
        <Group
            key={key}
            transform={drawing !== null && drawing !== undefined && drawing === draggedDrawing ? dragTransform : undefined}
        >
            {node}
        </Group>
    );

    // Live-смещение сбрасываем уже ПОСЛЕ того, как новые координаты рисунка попали в
    // состояние (иначе элемент на кадр «прыгнул» бы обратно на исходное место)
    useEffect(() => {
        if (draggedDrawing === null) {
            dragOffsetX.value = 0;
            dragOffsetY.value = 0;
        }
    }, [draggedDrawing, dragOffsetX, dragOffsetY]);

    // Очистка рисунков при смене инструмента
    useEffect(() => {
        if (toolBarInstrument === undefined) {
            // Можно очистить или оставить
        }
    }, [toolBarInstrument]);

    return (
        <View style={styles.container}>
            <ToolBar 
                tool={toolBarInstrument}
                cursorVisible={cursorVisible}
                drawingsHidden={drawingsHidden}
                drawingsBlocked={drawingsBlocked}
                setCursorVisable={toggleCursor}
                setToolBarInstrument={handleToolBarInstrumentChange}
            />
            <View style={styles.chartContainer}>
                <View ref={canvasAreaRef} style={styles.canvasContainer} onLayout={onLayout}>
                    <GestureDetector gesture={composedGesture}>
                        <Canvas 
                            ref={canvasRef}
                            style={{ width: '100%', height: "100%", backgroundColor: '#0a0c10' }}
                        >
                            {/* Группа для свечей и линий с одинаковой трансформацией */}
                            <Group transform={transformCandles}>
                                {/* Свечи */}
                                {chartComponent}

                                {/* Слой нарисованных элементов. Кнопка «скрыть объекты рисования»
                                    в тулбаре выставляет opacity 0: рисунки остаются в состоянии и
                                    на канвасе, поэтому повторный показ не пересчитывает геометрию. */}
                                <Group opacity={drawingsHidden ? 0 : 1}>
                                    {/* Живой штрих кисти. path — SharedValue, поэтому Skia
                                        перестраивает picture на UI-потоке на каждом кадре:
                                        линия видна в реальном времени, без ре-рендера Chart */}
                                    <Path
                                        path={drawingState.livePath}
                                        color="#FFFFFF"
                                        style="stroke"
                                        strokeWidth={3}
                                        strokeCap="round"
                                        strokeJoin="round"
                                    />

                                    {/* Завершенные пути */}
                                    {drawingState.paths.map((path, index) =>
                                        wrapDraggable(brushDrawings[index], `path-${index}`,
                                            <Path
                                                path={path}
                                                color="#FFFFFF"
                                                style="stroke"
                                                strokeWidth={3}
                                                strokeCap="round"
                                                strokeJoin="round"
                                            />
                                        )
                                    )}

                                    {/* Временная точка для линии тренда */}
                                    {drawingState.tempPoint && (
                                        <Circle
                                            cx={drawingState.tempPoint.x}
                                            cy={drawingState.tempPoint.y}
                                            r={6}
                                            color="#2962FF"
                                        />
                                    )}

                                    {/* Предпросмотр линии тренда в реальном времени (вторая точка не зафиксирована):
                                        «живой» сегмент от первой точки до текущей позиции курсора */}
                                    {toolBarInstrument === Tools.line &&
                                        drawingState.tempDrawing &&
                                        drawingState.tempDrawing.type === "trend line" &&
                                        drawingState.tempDrawing.coordinates.length === 1 &&
                                        drawingState.tempPoint && (
                                            <TrendLinePreview
                                                startX={drawingState.tempDrawing.coordinates[0].x}
                                                startY={drawingState.tempDrawing.coordinates[0].y}
                                                cursorX={cursorX}
                                                cursorY={cursorY}
                                            />
                                        )}

                                    {/* Линии тренда из drawings */}
                                    {drawingState.drawings
                                        .filter(d => d.type === "trend line")
                                        .map((drawing, index) => {
                                            if (drawing.coordinates.length >= 2) {
                                                const [start, end] = drawing.coordinates;
                                                return wrapDraggable(drawing, `trend-${index}`,
                                                    <Line
                                                        p1={{ x: start.x, y: start.y }}
                                                        p2={{ x: end.x, y: end.y }}
                                                        color="#2962FF"
                                                        strokeWidth={2}
                                                        style="stroke"
                                                    />
                                                );
                                            }
                                            return null;
                                        })}
                                    
                                    {/* Кисть из drawings (сглаженные кривые Безье) */}
                                    {drawingState.drawings
                                        .filter(d => d.type === "brush")
                                        .map((drawing, index) => {
                                            if (drawing.coordinates.length >= 1) {
                                                const path = buildSmoothPath(drawing.coordinates);
                                                return wrapDraggable(drawing, `brush-${index}`,
                                                    <Path
                                                        path={path}
                                                        color="#FFFFFF"
                                                        style="stroke"
                                                        strokeWidth={3}
                                                        strokeCap="round"
                                                        strokeJoin="round"
                                                    />
                                                );
                                            }
                                            return null;
                                        })}

                                    {/* Паттерны XABCD из drawings */}
                                    {drawingState.drawings
                                        .filter(d => d.type === "XABCD")
                                        .map((drawing, index) => {
                                            if (drawing.coordinates.length === 5) {
                                                return wrapDraggable(drawing, `xabcd-${index}`,
                                                    <XABCD
                                                        drawing={drawing}
                                                    />
                                                );
                                            }
                                            return null;
                                        })}

                                    {/* Предпросмотр паттерна XABCD в реальном времени:
                                        зафиксированные сегменты + «живой» сегмент до курсора */}
                                    {toolBarInstrument === Tools.XABCD &&
                                        drawingState.tempDrawing &&
                                        drawingState.tempDrawing.type === "XABCD" &&
                                        drawingState.tempPoint && (
                                            <XABCDPreview
                                                drawing={drawingState.tempDrawing}
                                                cursorX={cursorX}
                                                cursorY={cursorY}
                                            />
                                        )}

                                    {/* Полосы «длинная позиция» из drawings */}
                                    {drawingState.drawings
                                        .filter(d => d.type === "position length" && d.coordinates.length === 2)
                                        .map((drawing, index) => wrapDraggable(drawing, `long-position-${index}`,
                                            <LongPosition
                                                drawing={drawing}
                                                priceMin={min}
                                                priceMax={max}
                                                canvasHeight={size.height}
                                            />
                                        ))}

                                    {/* Текст из drawings (всегда белого цвета) */}
                                    {drawingState.drawings
                                        .filter(d => d.type === "text" && d.coordinates.length >= 1 && d.payload && d.payload.trim().length > 0)
                                        .map((drawing, index) => wrapDraggable(drawing, `chart-text-${index}`,
                                            <ChartText
                                                drawing={drawing}
                                            />
                                        ))}
                                </Group>

                            </Group>
                                
                            <Group opacity={drawingsHidden ? 0 : 1}>
                                {/* Уровни Фибоначчи — экранные координаты, двигаются в реальном времени */}
                                {drawingState.drawings
                                    .filter(d => d.type === "fibonacci levels" && d.coordinates.length === 2)
                                    .map((drawing, index) => (
                                        <Fibonacci
                                            key={`fibonacci-${index}`}
                                            p1={drawing.coordinates[0]}
                                            p2={drawing.coordinates[1]}
                                            payload={drawing.payload}
                                            cameraX={cameraX}
                                            cameraY={cameraY}
                                            scaleX={scaleX}
                                            scaleY={scaleY}
                                            canvasWidth={size.width}
                                            canvasHeight={size.height}
                                            priceMin={min}
                                            priceMax={max}
                                        />
                                    ))}

                                {/* Предпросмотр уровней Фибоначчи в реальном времени (вторая точка не зафиксирована):
                                    вторая точка — «живая» позиция курсора через shared values */}
                                {toolBarInstrument === Tools.fibonacci &&
                                    drawingState.tempDrawing &&
                                    drawingState.tempDrawing.type === "fibonacci levels" &&
                                    drawingState.tempDrawing.coordinates.length === 1 &&
                                    drawingState.tempPoint && (
                                        <Fibonacci
                                            p1={drawingState.tempDrawing.coordinates[0]}
                                            p2={drawingState.tempPoint}
                                            p2X={cursorX}
                                            p2Y={cursorY}
                                            cameraX={cameraX}
                                            cameraY={cameraY}
                                            scaleX={scaleX}
                                            scaleY={scaleY}
                                            canvasWidth={size.width}
                                            canvasHeight={size.height}
                                            priceMin={min}
                                            priceMax={max}
                                        />
                                    )}
                            </Group>

                            {/* Предпросмотр полосы «длинная позиция» в реальном времени:
                                вторая точка — «живая» позиция курсора через shared values */}
                            <Group transform={transformCandles} opacity={drawingsHidden ? 0 : 1}>
                                {toolBarInstrument === Tools["long position"] &&
                                    drawingState.tempDrawing &&
                                    drawingState.tempDrawing.type === "position length" &&
                                    drawingState.tempDrawing.coordinates.length === 1 &&
                                    drawingState.tempPoint && (
                                        <LongPosition
                                            drawing={drawingState.tempDrawing}
                                            p2X={cursorX}
                                            p2Y={cursorY}
                                            priceMin={min}
                                            priceMax={max}
                                            canvasHeight={size.height}
                                        />
                                    )}
                            </Group>

                            {cursorComponent}

                            {/** Индикаторы отображаются как toggleable overlay над ценой */}
                            {indicators.bb && dataRef.current.length > 0 && (
                                <Group transform={transformCandles}>
                                    <BollingerBands
                                        data={dataRef.current}
                                        shouldRender={true}
                                        options={DEFAULT_INDICATOR_OPTIONS}
                                        timeOrigin={timeOrigin}
                                        barInterval={barInterval}
                                        barStep={candleWidth + spacing}
                                        candleWidth={candleWidth}
                                        canvasWidth={size.width}
                                        canvasHeight={size.height}
                                        priceToY={priceToWorldY}
                                    />
                                </Group>
                            )}

                            {/** EMA — линия поверх BB (см. порядок в INDICATOR_META) */}
                            {indicators.ema && dataRef.current.length > 0 && (
                                <Group transform={transformCandles}>
                                    <EmaLine
                                        data={dataRef.current}
                                        shouldRender={true}
                                        options={DEFAULT_INDICATOR_OPTIONS}
                                        timeOrigin={timeOrigin}
                                        barInterval={barInterval}
                                        barStep={candleWidth + spacing}
                                        candleWidth={candleWidth}
                                        priceToY={priceToWorldY}
                                    />
                                </Group>
                            )}
                            {/* Панель Volume — гистограмма объёма над строкой дат
                                (и над панелью RSI, если она включена): бары полупрозрачные,
                                поэтому лежат поверх свечей, но под шкалой цены и дат. */}
                            {indicators.volume && dataRef.current.length > 0 && (
                                <VolumePane
                                    data={dataRef.current}
                                    shouldRender={true}
                                    timeOrigin={timeOrigin}
                                    barInterval={barInterval}
                                    barStep={candleWidth + spacing}
                                    candleWidth={candleWidth}
                                    canvasWidth={size.width}
                                    canvasHeight={size.height}
                                    bottomPadding={bottomPadding}
                                    bottomOffset={indicators.rsi ? INDICATOR_STYLE.rsiPaneHeight : 0}
                                    colorBullish={settings.bullishBarColor}
                                    colorBearish={settings.bearishBarColor}
                                    cameraX={cameraX}
                                    scaleX={scaleX}
                                />
                            )}

                            <Group transform={transformDates}>
                                {datesBarComponent}
                            </Group>

                            <Group transform={transformPrice}>
                                {priceBarComponent}
                            </Group>

                            {/* Панель RSI — после сетки дат и подписей цен: её
                                непрозрачное поле перекрывает всё «чужое» внутри
                                панели, поэтому там видны только показатели RSI.
                                Строка дат (bottomPadding) остаётся под панелью. */}
                            {indicators.rsi && dataRef.current.length > 0 && (
                                <RsiPane
                                    data={dataRef.current}
                                    shouldRender={true}
                                    options={DEFAULT_INDICATOR_OPTIONS}
                                    timeOrigin={timeOrigin}
                                    barInterval={barInterval}
                                    barStep={candleWidth + spacing}
                                    candleWidth={candleWidth}
                                    canvasWidth={size.width}
                                    canvasHeight={size.height}
                                    bottomPadding={bottomPadding}
                                    cameraX={cameraX}
                                    scaleX={scaleX}
                                />
                            )}
                        </Canvas>
                    </GestureDetector>

                    {/* Смайлики: RN-оверлей над канвасом, позиции привязаны к мировым координатам рисунков */}
                    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
                        {pendingEmojiPosition && (
                            <EmojiInsertAnchor
                                worldX={pendingEmojiPosition.worldX}
                                worldY={pendingEmojiPosition.worldY}
                                cameraX={cameraX}
                                cameraY={cameraY}
                                scaleX={scaleX}
                                scaleY={scaleY}
                            />
                        )}
                        {/* Смайлики-рисунки скрываются вместе с остальными нарисованными элементами,
                            а маркер точки вставки (pendingEmojiPosition) остаётся видимым */}
                        {!drawingsHidden && drawingState.drawings
                            .filter(d => d.type === "smile" && d.payload && d.payload.trim().length > 0 && d.coordinates.length >= 1)
                            .map((drawing, index) => (
                                <ChartEmoji
                                    key={`chart-smile-${drawing.payload}-${drawing.coordinates[0].x}-${drawing.coordinates[0].y}-${index}`}
                                    emoji={drawing.payload}
                                    worldX={drawing.coordinates[0].x}
                                    worldY={drawing.coordinates[0].y}
                                    offsetX={drawing === draggedDrawing ? dragOffsetX : undefined}
                                    offsetY={drawing === draggedDrawing ? dragOffsetY : undefined}
                                    cameraX={cameraX}
                                    cameraY={cameraY}
                                    scaleX={scaleX}
                                    scaleY={scaleY}
                                />
                            ))}
                    </View>

                    {/* OHLC свечи под курсором — левый верхний угол, пока курсор включён.
                        Оверлей лежит поверх канваса, поэтому виден поверх свечей и сетки. */}
                    <OhlcLegend
                        visible={cursorVisible}
                        data={data}
                        cursorX={cursorX}
                        timeOrigin={timeOrigin}
                        barInterval={barInterval}
                        barStep={barStep}
                        candleWidth={candleWidth}
                        spacing={spacing}
                        colorBullishCandle={settings.bullishBarColor}
                        colorBearishCandle={settings.bearishBarColor}
                    />
                </View>

                {pendingTextPosition && (
                    <TextInputOverlay
                        onConfirm={confirmText}
                        onCancel={() => setPendingTextPosition(null)}
                    />
                )}

                {pendingEmojiPosition && (
                    <CompactEmojiPicker
                        visible
                        position={{ x: pendingEmojiPosition.screenX, y: pendingEmojiPosition.screenY }}
                        onSelect={confirmEmoji}
                        onClose={() => setPendingEmojiPosition(null)}
                    />
                )}

                {/* Модалка подтверждения удаления нарисованного элемента.
                    Если объекты заблокированы замком — удаление не выполняется */}
                <DeleteDrawingModal
                    visible={!!pendingDeleteDrawing}
                    drawing={pendingDeleteDrawing}
                    onConfirm={() => {
                        if (pendingDeleteDrawing && !drawingsBlocked) {
                            removeDrawing(pendingDeleteDrawing);
                        }
                        setPendingDeleteDrawing(null);
                    }}
                    onClose={() => setPendingDeleteDrawing(null)}
                />
            </View>
        </View>
    );
}

ChartComponent.displayName = 'Chart';

export const Chart = memo(ChartComponent, (prevProps, nextProps) => {
    if (prevProps.chartType !== nextProps.chartType) return false;
    if (prevProps.timeframe !== nextProps.timeframe) return false;
    if (prevProps.symbol !== nextProps.symbol) return false;
    
    return true;
});

Chart.displayName = 'Memo(Chart)';

/** Размер и стиль маркера точки вставки смайлика (в экранных пикселях). */
const EMOJI_ANCHOR_SIZE = 40;

const EmojiInsertAnchor = memo(function EmojiInsertAnchor({
    worldX,
    worldY,
    cameraX,
    cameraY,
    scaleX,
    scaleY,
}: {
    worldX: number;
    worldY: number;
    cameraX: SharedValue<number>;
    cameraY: SharedValue<number>;
    scaleX: SharedValue<number>;
    scaleY: SharedValue<number>;
}) {
    const positionStyle = useAnimatedStyle(() => {
        'worklet';
        const sx = Math.max(0.3, Math.min(5, scaleX.value));
        const sy = Math.max(0.3, Math.min(5, scaleY.value));
        return {
            transform: [
                { translateX: (worldX - EMOJI_ANCHOR_SIZE / 2) * sx + cameraX.value },
                { translateY: (worldY - EMOJI_ANCHOR_SIZE / 2) * sy + cameraY.value },
            ],
        };
    });

    return (
        <Animated.View pointerEvents="none" style={[anchorStyles.box, positionStyle]}>
            <View style={anchorStyles.crossV} pointerEvents="none" />
            <View style={anchorStyles.crossH} pointerEvents="none" />
            <View style={anchorStyles.dot} pointerEvents="none" />
        </Animated.View>
    );
});

const anchorStyles = StyleSheet.create({
    box: {
        position: 'absolute',
        left: 0,
        top: 0,
        width: EMOJI_ANCHOR_SIZE,
        height: EMOJI_ANCHOR_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
    },
    crossV: {
        position: 'absolute',
        left: EMOJI_ANCHOR_SIZE / 2 - 0.75,
        top: 2,
        width: 1.5,
        height: EMOJI_ANCHOR_SIZE - 4,
        backgroundColor: '#4ecdc4',
        opacity: 0.9,
        borderRadius: 1,
    },
    crossH: {
        position: 'absolute',
        top: EMOJI_ANCHOR_SIZE / 2 - 0.75,
        left: 2,
        height: 1.5,
        width: EMOJI_ANCHOR_SIZE - 4,
        backgroundColor: '#4ecdc4',
        opacity: 0.9,
        borderRadius: 1,
    },
    dot: {
        position: 'absolute',
        left: EMOJI_ANCHOR_SIZE / 2 - 3,
        top: EMOJI_ANCHOR_SIZE / 2 - 3,
        width: 6,
        height: 6,
        borderRadius: 3,
        borderWidth: 1.5,
        borderColor: '#4ecdc4',
        backgroundColor: 'rgba(78, 205, 196, 0.35)',
    },
});
