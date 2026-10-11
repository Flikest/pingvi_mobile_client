import { DashPathEffect, Group, Line, Path, Rect, RoundedRect, Skia, Text as SkiaText } from '@shopify/react-native-skia';
import { useCallback, useMemo } from 'react';
import { useDerivedValue } from 'react-native-reanimated';
import { INDICATOR_STYLE } from '../../../../constants/indicators';
import { CandleDataset } from '../../../../dto/dto';
import { getIndicatorsData, type IndicatorOptions } from '../../../../utils/indicators';
import { timeToBarX } from '../chartLayout';
import { measureChartText, useChartFont } from '../useChartFont';

/**
 * Горизонтальные линии-сетка внутри панели RSI (70/30 рисуются отдельно).
 * Подписи всех уровней выводятся у правого края — как шкала цены в PriceBar.
 */
const RSI_GRID_LEVELS = [10, 20, 40, 50, 60, 80, 90] as const;

/**
 * RSI (Relative Strength Index, сглаживание Уолмера) отрисовывается в виде
 * отдельной панели внизу графика. Панель «привязана» к основному графику:
 * по оси X она использует те же shared значения translateX и scaleX, что и
 * свечи, поэтому при панорамировании или зуме линия двигается синхронно.
 *
 * Панель имеет фиксированную высоту (INDICATOR_STYLE.rsiPaneHeight) и свою
 * вертикальную шкалу с данными от 0 до 100.
 *
 * @param props
 */
export function RsiPane(props: {
    data: CandleDataset[] | undefined;
    shouldRender: boolean;
    options: IndicatorOptions;
    timeOrigin: number;
    barInterval: number;
    barStep: number;
    candleWidth: number;
    canvasWidth: number;
    canvasHeight: number;
    /** Отступ строки дат снизу: панель RSI заканчивается выше оси времени. */
    bottomPadding: number;
    cameraX: import('react-native-reanimated').SharedValue<number>;
    scaleX: import('react-native-reanimated').SharedValue<number>;
}) {
    const {
        data,
        shouldRender,
        options,
        timeOrigin,
        barInterval,
        barStep,
        candleWidth,
        canvasWidth,
        canvasHeight,
        bottomPadding,
        cameraX,
        scaleX,
    } = props;

    const rsiPoints = useMemo(() => {
        const { rsi } = getIndicatorsData(data ?? [], options);
        return rsi ?? [];
    }, [data, options]);

    // Нижняя граница панели: панель не залезает на строку дат (оси времени),
    // поэтому подписи дат остаются видны под полем RSI.
    const paneBottomY = canvasHeight - bottomPadding;

    // Ось Y: 0..100 -> пиксели внутри нижней панели. 100 — верхняя граница
    // панели, 0 — нижняя, что соответствует ориентации индикатора в TradingView.
    const rsiToY = useCallback(
        (value: number) => {
            const clamped = Math.max(0, Math.min(100, value));
            return paneBottomY - INDICATOR_STYLE.rsiPaneHeight * (clamped / 100);
        },
        [paneBottomY],
    );

    // X-камера: те же translateX/scaleX, что и у свечей (transformCandles),
    // чтобы линия RSI двигалась и масштабировалась синхронно с графиком.
    // Y остаётся экранным — панель привязана к низу канваса и не участвует
    // в вертикальном масштабировании цены.
    const xTransform = useDerivedValue(() => [
        { translateX: cameraX.value },
        { scaleX: scaleX.value },
    ]);

    // Путь заливки под линией RSI: строится в мировых координатах X
    // (как свечи), Y — экранные внутри панели.
    const RsiAreaPath = useMemo(() => {
        if (rsiPoints.length < 2) return Skia.Path.Make();

        const path = Skia.Path.Make();
        let started = false;

        for (const point of rsiPoints) {
            const x = timeToBarX(point.time, timeOrigin, barInterval, barStep) + candleWidth / 2;
            const y = rsiToY(point.value);

            if (!started) {
                path.moveTo(x, y);
                started = true;
            } else {
                path.lineTo(x, y);
            }
        }

        // Замыкаем область под линию: от последней точки горизонтально до
        // правого края, вниз до низа панели, по краю, вверх и назад.
        const lastX = timeToBarX(rsiPoints[rsiPoints.length - 1].time, timeOrigin, barInterval, barStep) + candleWidth / 2;
        const firstX = timeToBarX(rsiPoints[0].time, timeOrigin, barInterval, barStep) + candleWidth / 2;

        path.lineTo(lastX, paneBottomY);
        path.lineTo(firstX, paneBottomY);
        path.close();

        return path;
    }, [rsiPoints, timeOrigin, barInterval, barStep, candleWidth, paneBottomY, rsiToY]);

    // Сглаженный путь линии RSI для отрисовки (без замкнутия области).
    const rsiLinePath = useMemo(() => {
        if (rsiPoints.length < 2) return Skia.Path.Make();

        const path = Skia.Path.Make();
        let started = false;

        for (const point of rsiPoints) {
            const x = timeToBarX(point.time, timeOrigin, barInterval, barStep) + candleWidth / 2;
            const y = rsiToY(point.value);

            if (!started) {
                path.moveTo(x, y);
                started = true;
            } else {
                path.lineTo(x, y);
            }
        }

        return path;
    }, [rsiPoints, timeOrigin, barInterval, barStep, candleWidth, rsiToY]);

    // Текущее значение RSI (последняя точка с данными) — рисуется как
    // пунктирная линия с бейджем у правого края панели.
    const currentRsiValue = useMemo(() => {
        if (rsiPoints.length === 0) return null;

        // Берём точку с самым большим временем (последнюю в массиве, т.к.
        // данные идут в хронологическом порядке).
        const lastPoint = rsiPoints[rsiPoints.length - 1];
        return lastPoint.value;
    }, [rsiPoints]);

    const font = useChartFont(8);

    // --- отрисовка ---
    if (!shouldRender || rsiPoints.length === 0) return null;

    const panelTopY = paneBottomY - INDICATOR_STYLE.rsiPaneHeight;

    // Линия текущего значения RSI: пунктир + бейдж у правого края панели —
    // как текущая цена в PriceBar. Линия не перетаскивается: она всегда
    // показывает настоящее значение индикатора.
    const currentValueY = currentRsiValue !== null ? rsiToY(currentRsiValue) : null;
    const valueText = currentRsiValue !== null ? currentRsiValue.toFixed(2) : '';
    const badgeWidth = measureChartText(font, valueText, 11) + 12;
    const badgeHeight = 18;
    // Бейдж прижимается к границам панели, чтобы не «уезжать» за её пределы
    // на краевых уровнях (0/100).
    const badgeY = currentValueY !== null
        ? Math.max(
            panelTopY + 1,
            Math.min(paneBottomY - badgeHeight - 1, currentValueY - badgeHeight / 2),
        )
        : null;
    // Правое выравнивание подписей уровней: они заканчиваются слева от колонки
    // бейджа — как метки цены слева от RIGHT_PADDING в PriceBar.
    const labelsRightEdge = canvasWidth - badgeWidth - 8;

    return (
        <>
            {/* Непрозрачное поле панели: перекрывает нижнюю часть графика цен,
                сетку и подписи — внутри видны только показатели RSI */}
            <Rect
                x={0}
                y={panelTopY}
                width={canvasWidth}
                height={INDICATOR_STYLE.rsiPaneHeight}
                color="#0a0c10"
                opacity={1}
            />

            {/* Верхняя граница панели RSI */}
            <Line
                p1={{ x: 0, y: panelTopY }}
                p2={{ x: canvasWidth * 0.8, y: panelTopY }}
                color="#5A6472"
                strokeWidth={1}
            />


            {/* Линии-сетка уровней 10…90: едва заметный пунктир во всю ширину
                панели, а подписи — контрастные, у правого края */}
            {RSI_GRID_LEVELS.map((gridLevel) => (
                <Line
                    key={`rsi-grid-${gridLevel}`}
                    p1={{ x: 0, y: rsiToY(gridLevel) }}
                    p2={{ x: canvasWidth, y: rsiToY(gridLevel) }}
                    color={INDICATOR_STYLE.rsiGridLine}
                    strokeWidth={1}
                >
                    <DashPathEffect intervals={[4, 4]} />
                </Line>
            ))}
            {/* Метка индикатора в левом верхнем углу панели */}
            {font && (
                <SkiaText
                    font={font}
                    text={INDICATOR_STYLE.rsiPeriodLabel}
                    x={8}
                    y={panelTopY + 14}
                    color={INDICATOR_STYLE.rsiValueLabel}
                />
            )}

            {font && RSI_GRID_LEVELS.map((gridLevel) => {
                const gridText = String(gridLevel);

                return (
                    <SkiaText
                        key={`rsi-grid-label-${gridLevel}`}
                        font={font}
                        text={gridText}
                        x={labelsRightEdge - measureChartText(font, gridText, 11)}
                        y={rsiToY(gridLevel) - 4}
                        color={INDICATOR_STYLE.rsiGridLabel}
                    />
                );
            })}

            {/* Заливка под линию и сама линия RSI: мировые X (камера графика),
                экранные Y (панель привязана к низу канваса) */}
            <Group transform={xTransform}>
                <Path
                    path={RsiAreaPath}
                    color={INDICATOR_STYLE.rsiColor}
                    opacity={INDICATOR_STYLE.rsiAreaOpacity}
                />
                <Path
                    path={rsiLinePath}
                    color={INDICATOR_STYLE.rsiColor}
                    strokeWidth={INDICATOR_STYLE.rsiLineWidth}
                    style="stroke"
                />
            </Group>

            {/* Пунктирные линии перебежек (70 / 30) */}
            <Line
                p1={{ x: 0, y: rsiToY(70) }}
                p2={{ x: canvasWidth, y: rsiToY(70) }}
                color={INDICATOR_STYLE.rsiOverboughtLine}
                strokeWidth={1}
            >
                <DashPathEffect intervals={[8, 6]} />
            </Line>

            <Line
                p1={{ x: 0, y: rsiToY(30) }}
                p2={{ x: canvasWidth, y: rsiToY(30) }}
                color={INDICATOR_STYLE.rsiOversoldLine}
                strokeWidth={1}
            >
                <DashPathEffect intervals={[8, 6]} />
            </Line>

            {/* Подписи уровней перебежек — у правого края, как и вся шкала */}
            {font && (
                <>
                    <SkiaText
                        font={font}
                        text="70"
                        x={labelsRightEdge - measureChartText(font, '70', 11)}
                        y={rsiToY(70) - 4}
                        color={INDICATOR_STYLE.rsiOverboughtLabel}
                    />
                    <SkiaText
                        font={font}
                        text="30"
                        x={labelsRightEdge - measureChartText(font, '30', 11)}
                        y={rsiToY(30) - 4}
                        color={INDICATOR_STYLE.rsiOversoldLabel}
                    />
                </>
            )}

            {/* Линия настоящего значения RSI: пунктир + бейдж значения у правого
                края панели — как текущая цена в PriceBar. Линия статична:
                она всегда показывает текущее значение индикатора и не двигается. */}
            {currentValueY !== null && badgeY !== null && (
                <>
                    <Line
                        p1={{ x: 0, y: currentValueY }}
                        p2={{ x: canvasWidth, y: currentValueY }}
                        color={INDICATOR_STYLE.rsiColor}
                        strokeWidth={1.5}
                        strokeCap="round"
                    >
                        <DashPathEffect intervals={[6, 4]} />
                    </Line>

                    {font && (
                        <>
                            <RoundedRect
                                x={canvasWidth - badgeWidth - 30}
                                y={badgeY}
                                width={badgeWidth}
                                height={badgeHeight}
                                color={INDICATOR_STYLE.rsiColor}
                                opacity={0.9}
                                r={2}
                            />
                            <SkiaText
                                font={font}
                                text={valueText}
                                x={canvasWidth - badgeWidth - 23}
                                y={badgeY + badgeHeight / 2 + 4}
                                color="#FFFFFF"
                            />
                        </>
                    )}
                </>
            )}
        </>
    );
}
