import { Entypo } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SvgUri } from "react-native-svg";
import { DropdownIndicators } from "../components/ui/dropdown/DropdownIndicators";

import { Settings } from "../assets/svg/settings";
import { Chart } from "../components/ui/charts/Chart";
import { OrderBookChart } from "../components/ui/charts/orderBookChart";
import { ChartType, DropdownChartType } from "../components/ui/dropdown/DropdownChartType";
import { DropDownTimeFrame } from "../components/ui/dropdown/DropdownTimeFrame";
import { ShareChartModal } from "../components/ui/modals/ShareChartModal";
import { ModalChartSettings } from "../components/ui/modals/chartSettings";
import { CandleDataset } from "../dto/dto";
import { useSettings } from "../hooks/useSettings";
import { SharedChartPayload, useSharedChartStore } from "../store/useSharedChartStore";
import { useTradingPairStore } from "../store/useTradingPairStore";
import { useVisitbeChartSettingsModal } from "../store/useVisibleChartSettingsModal";
import { generateMockData } from "../utils/mockData";


// Таймфрейм графика по умолчанию (совпадает с Chart: timeframe="1d").
const CHART_TIMEFRAME = "1d";

// Русское склонение слова "чат" для уведомления об отправке.
const pluralizeChats = (count: number): string => {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return `${count} чат`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} чата`;
    return `${count} чатов`;
};

const styles = StyleSheet.create({
    traidingPair: {
        textTransform: "uppercase",
        fontFamily: "MyCustomFont",
        color: "#FFF",
        alignItems: "center",
        fontSize: 30
    },
    header: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "space-around",
        backgroundColor: "#14181f",
        borderBottomStartRadius: 20,
        borderBottomEndRadius: 20,
        paddingTop: 20
    },
    settingsBar: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "space-between",
        paddingHorizontal: 10,
        paddingVertical: 5,
        backgroundColor: "#0a0c10",
        alignItems: "center"
    },
    settingsBarInfo: {
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "center"
    },
    indicatorsButton: {
        padding: 6,
        justifyContent: "center",
        alignItems: "center",
        borderRadius: 6,
    },
    indicatorsButtonActive: {
        backgroundColor: "rgba(41, 98, 255, 0.2)",
    },
    settingsBarText: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        color: "#fff",
    },
    ohlc: {
        display: "flex",
        flexDirection: "row",
        alignSelf: "center",
    },
    ohlcText: {
        color: "#fff",
        fontFamily: "MyCustomFont",
        fontSize: 10
    },
    tabsContainer: {
        flexDirection: "row",
        alignItems: "center", 
        paddingHorizontal: 16,
        paddingVertical: 4,
        backgroundColor: "#0a0c10",
        gap: 20,
        height: 36,
    },
    tab: {
        paddingVertical: 4,
        position: "relative",
    },
    tabText: {
        fontFamily: "MyCustomFont",
        fontSize: 13,
        color: "#474f66",
        fontWeight: "500",
    },
    activeTabText: {
        color: "#9096a6",
    },
    activeIndicator: {
        position: "absolute",
        bottom: -4,
        left: 0,
        right: 0,
        height: 1.5,
        backgroundColor: "#2962ff",
    },
    chartContainer: {
        width: '100%',
        flex: 1,
        backgroundColor: "#0a0c10"
    },
    chartContent: {
        flex: 1,
    },
    infoContainer: {
        backgroundColor: "#14181f",
        marginTop: 5,
        padding: 15,
        borderRadius: 25
    },
    infoTitle: {
        color: "#FFF",
        fontFamily: "MyCustomFont",
        fontSize: 30
    },
    infoText: {
        color: "#FFF",
        fontFamily: "MyCustomFont"
    },
    headerLeft: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "space-around"
    },
    priceContainer: {
        alignSelf: "center"
    },
    headerRight: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    priceText: {
        fontSize: 20
    },
    usdPriceText: {
        color: "#FFF",
        fontSize: 18
    },
    shareButton: {
        backgroundColor: "#1e252f",
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
    },

    shareButtonText: {
        fontFamily: "MyCustomFont",
        fontSize: 13,
        fontWeight: "600",
        color: "#fff",
    },

    controls: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: "#0a0c10",
    },
});

const CoinPage = () => {
    const { width, height } = useWindowDimensions();
    const exchange = "Binance";
    const coinParagraph = "Bitcoin (BTC) is the first decentralized digital currency (cryptocurrency), created in 2009 by Satoshi Nakamoto, operating without a central bank or administrator. It uses blockchain technology to securely store transactions on an open ledger, enabling peer-to-peer payments without intermediaries, with a limited supply of 21 million coins.";
    
    const traidingPair = useTradingPairStore().tradingPair;
    const base_quotes_currency = useTradingPairStore().traidingPairSvgUrls;
    const setVisibleChartSettingsModal = useVisitbeChartSettingsModal().setModalVisible;

    const { settings } = useSettings();

    const [chartProvider, setChartProvider] = useState<string>("Chart");
    const [currentChartType, setCurrentChartType] = useState<ChartType>(ChartType.JAPANESE_CANDLES);

    // Инициализируем данные один раз через useRef, чтобы избежать пересоздания
    const initialDataRef = useRef(generateMockData(60, 100));
    const [chartData, setChartData] = useState(initialDataRef.current);

    // Фактические размеры области контента (вкладок). Order book строит свою
    // высоту от этого замера, чтобы занимать весь экран, а не фиксированную 1/3.
    const [contentSize, setContentSize] = useState({ width: 0, height: 0 });

    // Состояние модалки выбора чатов
    const [shareModalVisible, setShareModalVisible] = useState(false);
    const [sharePayload, setSharePayload] = useState<SharedChartPayload | null>(null);

    // Уведомление об отправке без Alert
    const [shareNotice, setShareNotice] = useState<string | null>(null);

    // Глобальный стор шеринга графиков (общий с ChatView).
    const shareToChats = useSharedChartStore((state) => state.shareToChats);

    // Мемоизируем обработчики
    const handleChartTypeChange = useCallback((type: ChartType) => {
        setCurrentChartType(type);
    }, []);

    // Пользователь нажал «поделиться»: фиксируем график и открываем выбор чатов
    const handleShareChart = useCallback(() => {
        const data = chartData;

        if (data.length === 0) {
            return;
        }

        setSharePayload({
            data,
            chartType: currentChartType,
            symbol: traidingPair,
            timeframe: CHART_TIMEFRAME,
        });
        setShareModalVisible(true);
    }, [chartData, currentChartType, traidingPair]);

    // Пользователь выбрал чаты — отправляем график только в них
    const handleShareConfirm = useCallback((chatIds: string[]) => {
        if (!sharePayload) return;

        const sent = shareToChats(sharePayload, chatIds);

        if (sent > 0) {
            setShareNotice(`Отправлено в ${pluralizeChats(sent)}`);
            setTimeout(() => setShareNotice(null), 2500);
        }

        setShareModalVisible(false);
        setSharePayload(null);
    }, [sharePayload, shareToChats]);

    const handleShareClose = useCallback(() => {
        setShareModalVisible(false);
        setSharePayload(null);
    }, []);

    // Мемоизируем функцию обновления данных
    // ОТЛИЧИЕ: не затираем текущую цепочку, а прикрепляем новую
    // историю СЛЕВА (с абсолютно новыми временными метками) и
    // удаляем старые свечи, которые перекрываются новым набором.
    // Без этого вторым нажатием `uponReachingLeftEdge` мы просто
    // затираем левую часть, и следующий запрос "сдвигается вперёд".
    const handleDataUpdate = useCallback((newData: CandleDataset[]) => {
        console.log(`🔄 Parent: Updating data, total: ${newData.length} candles`);
        if (newData.length === 0) {
            return;
        }

        // График теперь сам мокирует историю. Данный колбэк просто передаёт
        // актуальный набор свечей в Chart; мерж левой истории не нужно,
        // иначе внутренний мок чаще всего перекрывался внешними данными.
        setChartData(newData);
    }, []);


    // Мемоизируем вычисления цены
    const priceInfo = useMemo(() => {
        if (chartData.length === 0) {
            return { price: "0.00", color: "#FFF" };
        }
        
        const lastCandle = chartData[chartData.length - 1];
        const price = lastCandle.close.toFixed(2);
        const color = lastCandle.close > lastCandle.open 
            ? settings.bullishBarColor 
            : settings.bearishBarColor;
        
        return { price, color };
    }, [chartData, settings.bullishBarColor, settings.bearishBarColor]);

    // Мемоизируем данные для Chart
    const memoizedChartData = useMemo(() => chartData, [chartData]);

    // Мемоизируем пропсы для Chart. `data` — стартовый набор свечей (график
    // читает его только при первом рендере), `onDataUpdate` — синхронизация
    // обратно: когда график догружает историю слева, родитель запоминает
    // актуальный набор для кнопки «поделиться» и цены в хедере.
    const chartProps = useMemo(() => ({
        timeframe: CHART_TIMEFRAME,
        chartType: currentChartType,
        data: memoizedChartData,
        onDataUpdate: handleDataUpdate,
    }), [memoizedChartData, currentChartType, handleDataUpdate]);

    // Мемоизируем компонент Chart (содержимое вкладки "Chart")
    const chartComponent = useMemo(() => {
        return (
            <View style={{ flex: 1, backgroundColor: "#0a0c10" }}>
                <View style={styles.settingsBar}>
                    <View style={styles.settingsBarInfo}>
                        <Text style={styles.settingsBarText}>{exchange} </Text>  
                        <DropDownTimeFrame canvasHeight={300} exchangeName={exchange}/>
                    </View>

                    <View style={styles.settingsBarInfo}>
                        <DropdownChartType onTypeChange={handleChartTypeChange}/>
                    </View>

                    <View style={styles.settingsBarInfo}>
                        <DropdownIndicators/>
                    </View>

                    <View style={styles.settingsBarInfo}>
                        <Pressable 
                            onPress={() => setVisibleChartSettingsModal(true)} 
                            style={({ pressed }) => [
                                { borderRadius: 5 },
                                { padding: 10 },
                            ]}
                        >
                            <Settings/>
                        </Pressable>
                    </View>
                </View>

                <View style={{ flex: 1 }}>
                    <Chart {...chartProps} />
                </View>
            </View>
        );
    }, [
        exchange, 
        handleChartTypeChange, 
        setVisibleChartSettingsModal, 
        chartProps
    ]);

    // Мемоизируем OrderBookChart
    const orderBookData = useMemo(() => ({
        bids: [
            { price: 45250.75, quantity: 12.5, total: 565634.38 },
            { price: 45250.50, quantity: 8.3, total: 375579.15 },
            { price: 45250.25, quantity: 15.7, total: 710428.93 },
            { price: 45250.00, quantity: 22.1, total: 1000250.00 },
            { price: 45249.75, quantity: 18.4, total: 832595.40 },
            { price: 45249.50, quantity: 9.6, total: 434395.20 },
            { price: 45249.25, quantity: 14.2, total: 642539.35 },
            { price: 45249.00, quantity: 11.3, total: 511313.70 }
        ],
        asks: [
            { price: 45251.00, quantity: 10.2, total: 461560.20 },
            { price: 45251.25, quantity: 13.5, total: 610891.88 },
            { price: 45251.50, quantity: 7.8, total: 352961.70 },
            { price: 45251.75, quantity: 16.4, total: 742128.70 },
            { price: 45252.00, quantity: 19.3, total: 873363.60 },
            { price: 45252.25, quantity: 8.9, total: 402745.03 },
            { price: 45252.50, quantity: 12.1, total: 547555.25 },
            { price: 45252.75, quantity: 15.0, total: 678791.25 }
        ],
        maxVolume: 22.1,
        maxTotal: 1000250.00,
        spread: 0.25,
        midPrice: 45250.875
    }), []);

    // Добавляем логирование для отслеживания рендеров
    useEffect(() => {
        console.log('🔄 CoinPage rendered');
        console.log('📊 Chart data length:', chartData.length);
        console.log('📈 Chart type:', currentChartType);
        console.log('📱 Chart provider:', chartProvider);
    });

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <View style={{ backgroundColor: "#0a0c10", flex: 1, position: "relative" }}>
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <SvgUri uri={base_quotes_currency.base_currency} height={40} width={40} />
                        <Text style={styles.traidingPair}>{traidingPair}</Text>
                    </View>
                    <View style={styles.headerRight}>
                        <View style={styles.priceContainer}>
                            <Text style={[styles.priceText, { color: priceInfo.color }]}>
                                {priceInfo.price}
                            </Text>
                            <Text style={styles.usdPriceText}>≈0.99 USD</Text>
                        </View>
                        <Pressable
                            style={styles.shareButton}
                            onPress={handleShareChart}
                            hitSlop={8}
                            accessibilityRole="button"
                            accessibilityLabel="Поделиться графиком"
                        >
                            <Entypo name="share" size={24} color="black" />
                        </Pressable>
                    </View>
                </View>

                {/* Вкладки: Chart / Order book / Info */}
                <View style={styles.controls}>
                    <View style={styles.tabsContainer}>
                        <Pressable
                            onPress={() => setChartProvider("Chart")}
                            style={styles.tab}
                        >
                            <Text style={[styles.tabText, chartProvider === "Chart" && styles.activeTabText]}>
                                Chart
                            </Text>
                            {chartProvider === "Chart" && <View style={styles.activeIndicator} />}
                        </Pressable>
                        <Pressable
                            onPress={() => setChartProvider("OrderBook")}
                            style={styles.tab}
                        >
                            <Text style={[styles.tabText, chartProvider === "OrderBook" && styles.activeTabText]}>
                                Order book
                            </Text>
                            {chartProvider === "OrderBook" && <View style={styles.activeIndicator} />}
                        </Pressable>
                        <Pressable
                            onPress={() => setChartProvider("Info")}
                            style={styles.tab}
                        >
                            <Text style={[styles.tabText, chartProvider === "Info" && styles.activeTabText]}>
                                Info
                            </Text>
                            {chartProvider === "Info" && <View style={styles.activeIndicator} />}
                        </Pressable>
                    </View>
                </View>

                {/* Контент активной вкладки */}
                <View
                    style={styles.chartContainer}
                    onLayout={(event) => {
                        const { width: layoutWidth, height: layoutHeight } = event.nativeEvent.layout;
                        if (layoutWidth > 0 && layoutHeight > 0) {
                            setContentSize({ width: layoutWidth, height: layoutHeight });
                        }
                    }}
                >
                    <View style={styles.chartContent}>
                        {chartProvider === "Chart" && chartComponent}

                        {chartProvider === "OrderBook" && (
                            <View style={{ flex: 1, paddingHorizontal: 10, backgroundColor: "#0a0c10", gap: 6 }}>
                                <OrderBookChart
                                    orders={orderBookData}
                                    canvasWidth={contentSize.width || width}
                                    canvasHeight={contentSize.height || height}
                                />
                            </View>
                        )}

                        {chartProvider === "Info" && (
                            <ScrollView
                                style={{ flex: 1, backgroundColor: "#0a0c10" }}
                                contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 6 }}
                            >
                                <Text style={styles.infoText}>{coinParagraph}</Text>
                            </ScrollView>
                        )}
                    </View>
                </View>

                {shareNotice ? (
                    <View style={{ position: "absolute", top: 8, left: 0, right: 0, alignItems: "center", paddingHorizontal: 16, paddingVertical: 10, backgroundColor: "rgba(41, 98, 255, 0.92)", borderRadius: 10, zIndex: 100 }}>
                        <Text style={{ color: "#ffffff", fontFamily: "MyCustomFont", fontSize: 13, fontWeight: "600" }}>{shareNotice}</Text>
                    </View>
                ) : null}

                <ModalChartSettings />

                <ShareChartModal
                    visible={shareModalVisible}
                    chartLabel={`${traidingPair} • ${CHART_TIMEFRAME}`}
                    onConfirm={handleShareConfirm}
                    onClose={handleShareClose}
                />
            </View>
        </GestureHandlerRootView>
    );
};

export default CoinPage;
