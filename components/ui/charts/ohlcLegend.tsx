import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { runOnJS, SharedValue, useAnimatedReaction } from 'react-native-reanimated';
import { CandleDataset } from '../../../dto/dto';

/**
 * OHLC-легенда курсора.
 *
 * Пока курсор включён тулбаром, в левом верхнем углу графика показываются
 * Open/High/Low/Close свечи, над которой стоит перекрестие. Значения цветятся
 * в цвет бычьего/медвежьего бара (как в TradingView). Легенда — без фона и
 * обводки, одной строкой мелким шрифтом.
 *
 * Позиция курсора хранится в МИРОВЫХ координатах (та же система, что у свечей),
 * поэтому для выбора барра достаточно cursorX — камера и масштаб не нужны.
 * Пересчёт идёт на JS через runOnJS, но state живёт только в этом компоненте:
 * Chart при движении курсора не перерисовывается, setState происходит лишь
 * тогда, когда курсор перешёл на другой бар.
 */

/** Округление цены — как в подписях «Фибоначчи» и «Длинная позиция». */
const formatPrice = (price: number): string => {
    const abs = Math.abs(price);
    if (abs >= 1000) return price.toFixed(1);
    if (abs >= 100) return price.toFixed(2);
    if (abs >= 1) return price.toFixed(4);
    return price.toPrecision(4);
};

/** Индекс ближайшей к `time` свечи (данные отсортированы по возрастанию времени). */
const findNearestCandleIndex = (data: CandleDataset[], time: number): number => {
    let low = 0;
    let high = data.length - 1;

    if (time <= data[0].time) return 0;
    if (time >= data[high].time) return high;

    // Первая свеча с time >= target
    while (low < high) {
        const mid = (low + high) >> 1;
        if (data[mid].time < time) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }

    if (low === 0) return 0;
    // Из соседей слева/справа выбираем действительно ближайшую
    return time - data[low - 1].time <= data[low].time - time ? low - 1 : low;
};

export type OhlcLegendProps = {
    /** Курсор включён — легенда видна только в этом режиме. */
    visible: boolean;
    data: CandleDataset[];
    /** Позиция курсора в мировых координатах (X — вдоль оси времени). */
    cursorX: SharedValue<number>;
    /** Время первой свечи, зафиксированное при построении шкалы (см. Chart). */
    timeOrigin: number;
    /** Длительность бара в единицах времени свечи. */
    barInterval: number;
    /** Шаг бара в мировых координатах: candleWidth + spacing. */
    barStep: number;
    candleWidth: number;
    spacing: number;
    colorBullishCandle: string;
    colorBearishCandle: string;
};

const OhlcItem = (props: { label: string; value: string; color: string }) => (
    <View style={styles.item}>
        <Text style={styles.label}>{props.label}</Text>
        <Text style={[styles.value, { color: props.color }]}>{props.value}</Text>
    </View>
);

export function OhlcLegend(props: OhlcLegendProps) {
    const [candle, setCandle] = useState<CandleDataset | null>(null);

    // Свежие пропсы для колбэков: ref обновляется ПЕРЕД эффектами ниже,
    // чтобы runOnJS-вызовы и реакция всегда читали актуальные значения
    const propsRef = useRef(props);
    useEffect(() => {
        propsRef.current = props;
    });

    const updateFromWorldX = useCallback((worldX: number) => {
        const { visible, data, timeOrigin, barInterval, barStep, candleWidth, spacing } = propsRef.current;

        const clear = () => setCandle(prev => (prev === null ? prev : null));

        if (!visible || data.length === 0 || barInterval <= 0 || barStep <= 0) {
            clear();
            return;
        }

        // Мировая X → индекс бара. Границу выбора держим в зазоре между свечами:
        // тело бара занимает [x; x + candleWidth], следующий начинается на x + barStep,
        // значит граница проходит на candleWidth + spacing/2 от начала бара.
        const selectionBias = 1 - (candleWidth + spacing / 2) / barStep;
        const barIndex = Math.floor(worldX / barStep + selectionBias);
        const targetTime = timeOrigin + barIndex * barInterval;

        const nearest = data[findNearestCandleIndex(data, targetTime)];

        // Курсор ушёл за пределы данных: в зазоре у края (меньше одного бара)
        // ещё показываем крайнюю свечу, дальше — гасим легенду, чтобы не тянуть
        // устаревшие значения. Для баров внутри диапазона расхождение равно нулю.
        if (Math.abs(nearest.time - targetTime) > barInterval) {
            clear();
            return;
        }

        setCandle(prev => (prev === nearest ? prev : nearest));
    }, []);

    // Реакция на движение курсора: prepare всегда возвращает новый объект,
    // поэтому кадры без изменений отсекаем сравнением с previous (как в PriceBar)
    useAnimatedReaction(
        () => ({
            visible: props.visible,
            x: props.cursorX.value,
        }),
        (current, previous) => {
            'worklet';
            if (!current.visible) {
                return;
            }
            if (
                previous
                && previous.visible === current.visible
                && previous.x === current.x
            ) {
                return;
            }
            runOnJS(updateFromWorldX)(current.x);
        },
        [props.visible, props.cursorX, updateFromWorldX]
    );

    // Курсор выключен → легенда гаснет; данные/разметка обновились →
    // пересчитываем бар под неподвижным курсором
    useEffect(() => {
        if (!props.visible) {
            setCandle(null);
            return;
        }
        updateFromWorldX(props.cursorX.value);
    }, [
        props.visible,
        props.cursorX,
        props.data,
        props.timeOrigin,
        props.barInterval,
        props.barStep,
        props.candleWidth,
        props.spacing,
        updateFromWorldX,
    ]);

    if (!props.visible || candle === null) {
        return null;
    }

    const valueColor = candle.close >= candle.open
        ? props.colorBullishCandle
        : props.colorBearishCandle;

    return (
        <View style={styles.container} pointerEvents="none">
            <OhlcItem label="O" value={formatPrice(candle.open)} color={valueColor} />
            <OhlcItem label="H" value={formatPrice(candle.high)} color={valueColor} />
            <OhlcItem label="L" value={formatPrice(candle.low)} color={valueColor} />
            <OhlcItem label="C" value={formatPrice(candle.close)} color={valueColor} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        top: 6,
        left: 8,
        // Одна строка: без переноса, поэтому maxWidth не нужен — значения O/H/L/C
        // укладываются в одну линию даже на узких экранах
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    item: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginRight: 6,
    },
    label: {
        fontSize: 10,
        color: '#787B86',
        marginRight: 2,
        fontFamily: 'MyCustomFont',
    },
    value: {
        fontSize: 10,
        fontFamily: 'MyCustomFont',
    },
});

