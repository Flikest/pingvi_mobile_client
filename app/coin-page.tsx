import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SvgUri } from "react-native-svg";
import { Indikators } from "../assets/svg/indicators";
import { Settings } from "../assets/svg/settings";
import AdvancedTradingViewWidgetChart from "../components/ui/charts/AdvancedTradingViewChart/AdvancedTraingViewChart";
import { Chart } from "../components/ui/charts/Chart";
import { OrderBookChart } from "../components/ui/charts/orderBookChart";
import { ChartType, DropdownChartType } from "../components/ui/dropdown/dropdownChartType";
import { DropDownTimeFrame } from "../components/ui/dropdown/dropdownTimeFrame";
import { ModalChartSettings } from "../components/ui/modals/chartSettings";
import { CandleDataset } from "../dto/dto";
import { useSettings } from "../hooks/useSettings";
import { useTradingPairStore } from "../store/useTradingPairStore";
import { useVisitbeChartSettingsModal } from "../store/useVisibleChartSettingsModal";
import { generateHistoricalMockData, generateMockData } from "../utils/mockData";

const mockData1 = generateMockData(60, 100);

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
    priceText: {
        fontSize: 20
    },
    usdPriceText: {
        color: "#FFF",
        fontSize: 18
    },
    chartWrapper: {
        flex: 1,
        backgroundColor: "#0a0c10"
    }
});

const CoinPage = () => {
    const { width, height } = useWindowDimensions();
    const exchange = "Binance";
    const coinParagraph = "Bitcoin (BTC) is the first decentralized digital currency (cryptocurrency), created in 2009 by Satoshi Nakamoto, operating without a central bank or administrator. It uses blockchain technology to securely store transactions on an open ledger, enabling peer-to-peer payments without intermediaries, with a limited supply of 21 million coins.";
    
    const traidingPair = useTradingPairStore().tradingPair;
    const base_quotes_currency = useTradingPairStore().traidingPairSvgUrls;
    const setVisibleChartSettingsModal = useVisitbeChartSettingsModal().setModalVisible;

    const { settings } = useSettings();
    
    const [chartProvider, setChartProvider] = useState<string>("TradingView");
    const [currentChartType, setCurrentChartType] = useState<ChartType>(ChartType.JAPANESE_CANDLES);
    
    // Инициализируем данные один раз через useRef, чтобы избежать пересоздания
    const initialDataRef = useRef(generateMockData(60, 100));
    const [chartData, setChartData] = useState(initialDataRef.current);
    
    // Мемоизируем обработчики
    const handleChartTypeChange = useCallback((type: ChartType) => {
        setCurrentChartType(type);
    }, []);

    // Мемоизируем функцию загрузки данных
    const loadMoreData = useCallback(() => {
        if (chartData.length === 0) return [];
        
        const firstCandle = chartData[0];
        // Безопасное вычисление интервала
        let interval = 60;
        if (chartData.length > 1) {
            const diff = chartData[1].time - chartData[0].time;
            if (diff > 0) {
                interval = diff;
            }
        }

        const newData = generateHistoricalMockData(
            firstCandle.time,
            interval,
            50,
            firstCandle.open,
        );
        
        console.log(`📊 Loaded ${newData.length} new candles`);
        return newData;
    }, [chartData]); // Зависимость от chartData

    // Мемоизируем функцию обновления данных
    const handleDataUpdate = useCallback((newData: CandleDataset[]) => {
        console.log(`🔄 Parent: Updating data, total: ${newData.length} candles`);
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

    // Мемоизируем пропсы для Chart
    const chartProps = useMemo(() => ({
        data: memoizedChartData,
        timeframe: "1d" as const,
        chartType: currentChartType,
        uponReachingLeftEdge: loadMoreData,
        onDataUpdate: handleDataUpdate,
    }), [memoizedChartData, currentChartType, loadMoreData, handleDataUpdate]);

    // Мемоизируем компонент Chart
    const chartComponent = useMemo(() => {
        if (chartProvider === "TradingView") {
            return <AdvancedTradingViewWidgetChart data={memoizedChartData} />;
        }
        
        return (
            <View style={{ flex: 1, backgroundColor: "#0a0c10" }}>
                <View style={styles.settingsBar}>
                    <View style={styles.settingsBarInfo}>
                        <Text style={styles.settingsBarText}>{exchange} </Text>  
                        <DropDownTimeFrame canvasHeight={300}/>
                    </View>

                    <View style={styles.settingsBarInfo}>
                        <DropdownChartType onTypeChange={handleChartTypeChange}/>
                    </View>

                    <View style={styles.settingsBarInfo}>
                        <Indikators/>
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
        chartProvider, 
        memoizedChartData, 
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
        <GestureHandlerRootView>
            <ScrollView style={{ backgroundColor: "#0a0c10", flex: 1, position: "relative" }}>
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <SvgUri uri={base_quotes_currency.base_currency} height={40} width={40} />
                        <Text style={styles.traidingPair}>{traidingPair}</Text>
                    </View>
                    <View style={styles.priceContainer}>
                        <Text style={[styles.priceText, { color: priceInfo.color }]}>
                            {priceInfo.price}
                        </Text>
                        <Text style={styles.usdPriceText}>≈0.99 USD</Text>
                    </View>
                </View>

                <View style={{ height: height * 0.65, width: '100%' }}>
                    <View style={styles.tabsContainer}>
                        <Pressable 
                            onPress={() => setChartProvider("TradingView")}
                            style={styles.tab}
                        >
                            <Text style={[
                                styles.tabText, 
                                chartProvider === "TradingView" && styles.activeTabText
                            ]}>
                                TradingView
                            </Text>
                            {chartProvider === "TradingView" && <View style={styles.activeIndicator} />}
                        </Pressable>
                        
                        <Pressable 
                            onPress={() => setChartProvider("PingVi")}
                            style={styles.tab}
                        >
                            <Text style={[
                                styles.tabText, 
                                chartProvider === "PingVi" && styles.activeTabText
                            ]}>
                                PingVi
                            </Text>
                            {chartProvider === "PingVi" && <View style={styles.activeIndicator} />}
                        </Pressable>
                    </View>

                    <View style={styles.chartContainer}>
                        {chartComponent}
                    </View>
                </View>

                <OrderBookChart 
                    orders={orderBookData}
                    canvasWidth={width} 
                    canvasHeight={height / 3} 
                />

                <View style={styles.infoContainer}>
                    <Text style={styles.infoTitle}>Info</Text>
                    <Text style={styles.infoText}>{coinParagraph}</Text>
                </View>

                <ModalChartSettings />
            </ScrollView>
        </GestureHandlerRootView>
    );
};

export default CoinPage;
