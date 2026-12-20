import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { OrderBookData, OrderBookEntry } from "../../../dto/dto";
import { useSettings } from "../../../hooks/useSettings";
import { useTradingPairStore } from "../../../store/useInvestChartValues";

// Фиксированные размеры блоков: вся разметка стакана строится от них,
// чтобы он всегда точно вписывался в высоту, переданную со страницы
const CONTROLS_HEIGHT = 32;
const COLUMN_HEADER_HEIGHT = 20;
const SPREAD_HEIGHT = 26;
const FOOTER_HEIGHT = 38;
const ROW_HEIGHT = 22;
const MIN_ROWS_PER_SIDE = 3;
const CHROME_HEIGHT =
    CONTROLS_HEIGHT + COLUMN_HEADER_HEIGHT + SPREAD_HEIGHT + FOOTER_HEIGHT;

const COLORS = {
    background: "#0a0c10",
    panel: "#0f1217",
    border: "#161b24",
    text: "#e7e9ee",
    muted: "#7a8296",
    faint: "#474f66",
    accent: "#2962ff",
} as const;

type BookRow = {
    price: number;
    quantity: number;
    /** Кумулятивный оборот (price * quantity) от лучшей цены до текущего уровня */
    cumulative: number;
};

type Side = "bid" | "ask";


/** Число знаков после запятой в шаге цены (0.25 → 2, 5 → 0) */
const decimalsOf = (step: number): number =>
    step.toString().split(".")[1]?.length ?? 0;

/** Округление до 1e-8 — убирает шум двоичной арифметики в шагах и итогах */
const normalize = (value: number): number => Math.round(value * 1e8) / 1e8;

/** Нижняя граница ценового бакета для агрегации */
const bucketPrice = (price: number, step: number): number =>
    normalize(Math.floor(price / step + 1e-9) * step);

/** 1000250 → "1,000,250" */
const groupThousands = (value: number, decimals: number): string => {
    const [integer, fraction] = value.toFixed(decimals).split(".");
    const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return fraction ? `${grouped}.${fraction}` : grouped;
};

/** Ширина в процентах для inline-стилей: 63.42 → "63.42%" */
const percentWidth = (value: number): `${number}%` =>
    `${value.toFixed(2)}%` as `${number}%`;

/** Компактная запись больших чисел для футера: 4810000 → "4.81M" */
const formatCompact = (value: number): string => {
    if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
    if (value >= 1e6) return `${(value / 1e6).toFixed(2)}M`;
    if (value >= 1e3) return `${(value / 1e3).toFixed(1)}K`;
    return value.toFixed(2);
};

/** Минимальный шаг цены, который есть в данных */
const detectTick = (entries: OrderBookEntry[]): number => {
    const prices = entries.map((entry) => entry.price).sort((a, b) => a - b);
    let min = Infinity;
    for (let i = 1; i < prices.length; i++) {
        const diff = normalize(prices[i] - prices[i - 1]);
        if (diff > 0 && diff < min) min = diff;
    }
    return Number.isFinite(min) && min > 0 ? min : 0.01;
};

/** Варианты агрегации: тик данных + «круглые» шаги 1/2/5 × 10^n */
const buildStepOptions = (tick: number): number[] => {
    const nice: number[] = [];
    for (let exp = -4; exp <= 4; exp++) {
        for (const factor of [1, 2, 5]) nice.push(normalize(factor * 10 ** exp));
    }
    return [tick, ...nice.filter((value) => value > tick + 1e-12)].slice(0, 5);
};

/** Агрегация уровней по шагу + расчет кумулятивной глубины от лучшей цены */
const aggregateSide = (
    entries: OrderBookEntry[],
    step: number,
    side: Side,
): BookRow[] => {
    const quantities = new Map<number, number>();
    entries.forEach((entry) => {
        const price = bucketPrice(entry.price, step);
        quantities.set(price, (quantities.get(price) ?? 0) + entry.quantity);
    });

    const rows = Array.from(quantities, ([price, quantity]) => ({
        price,
        quantity,
    }));
    rows.sort((a, b) => (side === "bid" ? b.price - a.price : a.price - b.price));

    let cumulative = 0;
    return rows.map((row) => {
        cumulative = normalize(cumulative + row.price * row.quantity);
        return { ...row, cumulative };
    });
};

export function OrderBookChart(props: {
    orders: OrderBookData;
    canvasWidth: number;
    canvasHeight: number;
}) {
    const { settings } = useSettings();
    const tradingPair: string = useTradingPairStore().tradingPair;
    const [baseAsset = "", quotation = ""] = tradingPair.split("/");
    const base = baseAsset.toUpperCase();
    const quote = quotation.toUpperCase();
    const { orders } = props;

    // --- Агрегация (grouping) ценовых уровней ---
    const tick = useMemo(
        () => Math.min(detectTick(orders.bids), detectTick(orders.asks)),
        [orders],
    );
    const stepOptions = useMemo(() => buildStepOptions(tick), [tick]);
    const [selectedStep, setSelectedStep] = useState<number | null>(null);
    const step =
        selectedStep !== null && stepOptions.includes(selectedStep)
            ? selectedStep
            : tick;
    const priceDecimals = decimalsOf(step);

    const bids = useMemo(
        () => aggregateSide(orders.bids, step, "bid"),
        [orders.bids, step],
    );
    const asks = useMemo(
        () => aggregateSide(orders.asks, step, "ask"),
        [orders.asks, step],
    );

    // --- Спред и средняя цена считаются по сырым данным, без агрегации ---
    const rawBestBid = useMemo(
        () =>
            orders.bids.length > 0
                ? Math.max(...orders.bids.map((entry) => entry.price))
                : 0,
        [orders.bids],
    );
    const rawBestAsk = useMemo(
        () =>
            orders.asks.length > 0
                ? Math.min(...orders.asks.map((entry) => entry.price))
                : 0,
        [orders.asks],
    );
    const hasPrices = rawBestBid > 0 && rawBestAsk > 0;
    const spread = hasPrices ? normalize(rawBestAsk - rawBestBid) : orders.spread;
    const midPrice = hasPrices
        ? normalize((rawBestAsk + rawBestBid) / 2)
        : orders.midPrice;
    const spreadPercent = midPrice > 0 ? (spread / midPrice) * 100 : 0;
    const spreadDecimals = Math.max(priceDecimals, 2);

    // --- Сколько уровней помещается в доступную высоту ---
    const bodyHeight = Math.max(
        props.canvasHeight - CHROME_HEIGHT,
        MIN_ROWS_PER_SIDE * 2 * ROW_HEIGHT,
    );
    const sideHeight = Math.floor(bodyHeight / 2);
    const rowsPerSide = Math.max(
        MIN_ROWS_PER_SIDE,
        Math.floor(sideHeight / ROW_HEIGHT),
    );

    // Ближайшие к спреду уровни; ask-блок рисуется снизу вверх (лучший — у спреда)
    const visibleBids = bids.slice(0, rowsPerSide);
    const visibleAsks = asks.slice(0, rowsPerSide).reverse();

    // Шкала глубины — по видимым уровням, чтобы бары использовали всю ширину
    const cumulativeValues = [...visibleBids, ...visibleAsks].map(
        (row) => row.cumulative,
    );
    const maxCumulative =
        cumulativeValues.length > 0 ? Math.max(...cumulativeValues) : 0;

    // --- Итоговая пропорция глубины сторон (весь стакан) ---
    const bidDepth = bids.length > 0 ? bids[bids.length - 1].cumulative : 0;
    const askDepth = asks.length > 0 ? asks[asks.length - 1].cumulative : 0;
    const depthTotal = bidDepth + askDepth;
    const bidRatio = depthTotal > 0 ? (bidDepth / depthTotal) * 100 : 50;
    const askRatio = 100 - bidRatio;

    const isBookEmpty = bids.length === 0 && asks.length === 0;

    const barWidth = (row: BookRow): `${number}%` => {
        if (maxCumulative <= 0) return "0%";
        const percent = Math.min(100, (row.cumulative / maxCumulative) * 100);
        return percentWidth(percent);
    };

    const renderRow = (row: BookRow, side: Side) => {
        const color =
            side === "bid" ? settings.bullishBarColor : settings.bearishBarColor;
        const qtyDecimals = row.quantity >= 1000 ? 2 : 4;
        return (
            <View
                key={`${side}-${row.price}`}
                style={[styles.row, styles.rowStretch]}
            >
                {/* Кумулятивный бар глубины: якорь справа, как на биржах */}
                <View style={[styles.barWrap, { width: barWidth(row) }]}>
                    <View style={[styles.barEdge, { backgroundColor: color }]} />
                    <View style={[styles.barFill, { backgroundColor: color }]} />
                </View>

                <View style={styles.rowContent}>
                    <Text
                        style={[styles.cell, styles.priceCell, { color }]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                    >
                        {row.price.toFixed(priceDecimals)}
                    </Text>
                    <Text
                        style={[styles.cell, styles.numCell]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                    >
                        {row.quantity.toFixed(qtyDecimals)}
                    </Text>
                    <Text
                        style={[styles.cell, styles.numCell, styles.totalCell]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                    >
                        {groupThousands(row.cumulative, 0)}
                    </Text>
                </View>
            </View>
        );
    };


    return (
        <View
            style={[
                styles.container,
                { width: props.canvasWidth, height: props.canvasHeight },
            ]}
        >
            {/* Агрегация ценовых уровней */}
            <View style={styles.controls}>
                <Text style={styles.controlsLabel}>Group</Text>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.controlsScroll}
                >
                    {stepOptions.map((option) => {
                        const active = option === step;
                        return (
                            <Pressable
                                key={option}
                                onPress={() => setSelectedStep(option)}
                                style={[styles.chip, active && styles.chipActive]}
                            >
                                <Text
                                    style={[styles.chipText, active && styles.chipTextActive]}
                                >
                                    {option}
                                </Text>
                            </Pressable>
                        );
                    })}
                </ScrollView>
            </View>

            {/* Заголовки колонок */}
            <View style={styles.columnHeader}>
                <Text style={[styles.headerCell, styles.priceCell]}>
                    Price({quote})
                </Text>
                <Text style={[styles.headerCell, styles.numCell]}>
                    Qty({base})
                </Text>
                <Text style={[styles.headerCell, styles.numCell]}>
                    Total({quote})
                </Text>
            </View>

            <View style={styles.body}>
                {isBookEmpty ? (
                    <Text style={styles.empty}>No order book data</Text>
                ) : (
                    <>
                        <View style={styles.asksSide}>
                            {visibleAsks.map((row) => renderRow(row, "ask"))}
                        </View>

                        <View style={styles.spreadRow}>
                            <View style={styles.spreadInfo}>
                                <Text style={styles.spreadLabel}>Spread</Text>
                                <Text style={styles.spreadValue}>
                                    {spread.toFixed(spreadDecimals)}
                                </Text>
                                <Text style={styles.spreadPercent}>
                                    ({spreadPercent.toFixed(3)}%)
                                </Text>
                            </View>
                            <Text style={styles.midPrice}>
                                Mid {midPrice.toFixed(spreadDecimals)}
                            </Text>
                        </View>

                        <View style={styles.bidsSide}>
                            {visibleBids.map((row) => renderRow(row, "bid"))}
                        </View>
                    </>
                )}
            </View>

            {/* Пропорция глубины сторон */}
            <View style={styles.footer}>
                <View style={styles.ratioTrack}>
                    <View
                        style={{
                            width: percentWidth(bidRatio),
                            height: "100%",
                            backgroundColor: settings.bullishBarColor,
                        }}
                    />
                    <View
                        style={{
                            flex: 1,
                            height: "100%",
                            backgroundColor: settings.bearishBarColor,
                        }}
                    />
                </View>
                <View style={styles.ratioLabels}>
                    <Text
                        style={[styles.ratioText, { color: settings.bullishBarColor }]}
                    >
                        Bids {bidRatio.toFixed(1)}% · Σ {formatCompact(bidDepth)}
                    </Text>
                    <Text
                        style={[
                            styles.ratioText,
                            { color: settings.bearishBarColor, textAlign: "right" },
                        ]}
                    >
                        Σ {formatCompact(askDepth)} · {askRatio.toFixed(1)}% Asks
                    </Text>
                </View>
            </View>
        </View>
    );
}


const styles = StyleSheet.create({
    container: {
        backgroundColor: COLORS.background,
        overflow: "hidden",
    },

    controls: {
        height: CONTROLS_HEIGHT,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        gap: 8,
        backgroundColor: COLORS.panel,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.border,
    },
    controlsLabel: {
        fontFamily: "MyCustomFont",
        fontSize: 11,
        color: COLORS.faint,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    controlsScroll: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingRight: 10,
    },
    chip: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: COLORS.border,
        backgroundColor: "rgba(255,255,255,0.02)",
    },
    chipActive: {
        borderColor: COLORS.accent,
        backgroundColor: "rgba(41,98,255,0.16)",
    },
    chipText: {
        fontFamily: "MyCustomFont",
        fontSize: 11,
        color: COLORS.muted,
    },
    chipTextActive: {
        color: COLORS.accent,
    },

    columnHeader: {
        height: COLUMN_HEADER_HEIGHT,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        backgroundColor: COLORS.background,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: COLORS.border,
    },
    headerCell: {
        fontFamily: "MyCustomFont",
        fontSize: 10,
        color: COLORS.faint,
        textTransform: "uppercase",
        letterSpacing: 0.3,
    },

    body: {
        flex: 1,
    },
    asksSide: {
        flex: 1,
        justifyContent: "flex-end",
        overflow: "hidden",
    },
    bidsSide: {
        flex: 1,
        justifyContent: "flex-start",
        overflow: "hidden",
    },
    empty: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: COLORS.muted,
        textAlign: "center",
        marginTop: 24,
    },

    row: {
        height: ROW_HEIGHT,
        justifyContent: "center",
    },
    // Строки растягиваются на всю высоту своей половины стакана, поэтому
    // стакан всегда занимает весь экран, а не скукоживается у спреда по центру.
    rowStretch: {
        flex: 1,
    },
    barWrap: {
        position: "absolute",
        right: 0,
        top: 0,
        bottom: 0,
        flexDirection: "row",
    },
    barEdge: {
        width: 2,
        opacity: 0.9,
    },
    barFill: {
        flex: 1,
        opacity: 0.16,
    },
    rowContent: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
    },
    cell: {
        fontFamily: "MyCustomFont",
        fontSize: 11,
        color: COLORS.text,
    },
    priceCell: {
        flex: 1.2,
    },
    numCell: {
        flex: 1,
        textAlign: "right",
    },
    totalCell: {
        color: COLORS.muted,
    },

    spreadRow: {
        height: SPREAD_HEIGHT,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 10,
        backgroundColor: COLORS.panel,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: COLORS.border,
    },
    spreadInfo: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    spreadLabel: {
        fontFamily: "MyCustomFont",
        fontSize: 10,
        color: COLORS.faint,
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
    spreadValue: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: COLORS.text,
    },
    spreadPercent: {
        fontFamily: "MyCustomFont",
        fontSize: 11,
        color: COLORS.muted,
    },
    midPrice: {
        fontFamily: "MyCustomFont",
        fontSize: 11,
        color: COLORS.muted,
    },

    footer: {
        height: FOOTER_HEIGHT,
        paddingHorizontal: 10,
        paddingTop: 6,
        paddingBottom: 6,
        justifyContent: "space-between",
        gap: 4,
        backgroundColor: COLORS.panel,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: COLORS.border,
    },
    ratioTrack: {
        height: 4,
        flexDirection: "row",
        borderRadius: 2,
        overflow: "hidden",
        backgroundColor: COLORS.border,
    },
    ratioLabels: {
        flexDirection: "row",
        justifyContent: "space-between",
    },
    ratioText: {
        fontFamily: "MyCustomFont",
        fontSize: 10,
    },
});

