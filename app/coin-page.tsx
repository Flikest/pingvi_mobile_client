import { useState } from "react";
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
import { useTradingPairStore } from "../store/useTradingPairStore";
import { useVisitbeChartSettingsModal } from "../store/useVisibleChartSettingsModal";

export const generateMockData = (intervalSeconds: number, count: number): CandleDataset[] => {
    const startTime = 1704101400;
    const data: CandleDataset[] = [];
    let price = 100;
    
    for (let i = 0; i < count; i++) {
        const change = (Math.random() - 0.5) * 2;
        const close = price + change;
        data.push({
            time: startTime + (i * intervalSeconds),
            open: price,
            close: close,
            high: Math.max(price, close) + Math.random(),
            low: Math.min(price, close) - Math.random(),
        });
        price = close;
    }
    return data;
};

const mockData1s = generateMockData(1, 100);
const mockData1 = generateMockData(60, 100);
const mockData1h = generateMockData(3600, 100);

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
    addButtonPressed: {
        backgroundColor: 'rgba(47, 133, 20, 0.42)',
        borderRadius: 5,
        padding: 10,
    },
    addButton: {
        backgroundColor: '#ffffff00',
        borderRadius: 5,
        padding: 10,
    },
    addButtonText: {
        color: "#FFF",
        textAlign: "center",
        fontFamily: "MyCustomFont",
        fontSize: 15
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

enum Chapters {
    CHART,
    TA,
}

const CoinPage = () => {
    const { width, height } = useWindowDimensions();
    const exchange = "Binance";
    const coinParagraph = "Bitcoin (BTC) is the first decentralized digital currency (cryptocurrency), created in 2009 by Satoshi Nakamoto, operating without a central bank or administrator. It uses blockchain technology to securely store transactions on an open ledger, enabling peer-to-peer payments without intermediaries, with a limited supply of 21 million coins.";
    
    const traidingPair = useTradingPairStore().tradingPair;
    const base_quotes_currency = useTradingPairStore().traidingPairSvgUrls;
    const setVisibleChartSettingsModal = useVisitbeChartSettingsModal().setModalVisible;
    
    const [chartProvider, setChartProvider] = useState<string>("TradingView");
    const [currentChartType, setCurrentChartType] = useState<ChartType>(ChartType.JAPANESE_CANDLES);
    
    const handleChartTypeChange = (type: ChartType) => {
        setCurrentChartType(type);
    };

    const color = mockData1[mockData1.length - 1].close > mockData1[mockData1.length - 1].open ? "#4ebe19" : "#921f1f";
    const lastPrice = mockData1[mockData1.length - 1].close.toFixed(2);
    
    return (
        <GestureHandlerRootView>
            <ScrollView style={{ backgroundColor: "#0a0c10", flex: 1, position: "relative" }}>
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <SvgUri uri={base_quotes_currency.base_currency} height={40} width={40} />
                        <Text style={styles.traidingPair}>{traidingPair}</Text>
                    </View>
                    <View style={styles.priceContainer}>
                        <Text style={[styles.priceText, { color: color }]}>
                            {String(lastPrice)}
                        </Text>
                        <Text style={styles.usdPriceText}>≈0.99 USD</Text>
                    </View>
                </View>

                {/* График с вкладками */}
                <View style={{ height: height * 0.8, width: '100%' }}>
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
                        {chartProvider === "TradingView" ? (
                            <AdvancedTradingViewWidgetChart data={mockData1} />
                        ) : (
                            // Только для PingVi показываем настройки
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
                                        <Pressable onPress={() => setVisibleChartSettingsModal(true)} style={({ pressed }) => [
                                            { borderRadius: 5 },
                                            { padding: 10 },
                                        ]}>
                                            <Settings/>
                                        </Pressable>
                                    </View>
                                </View>

                                <View style={{ flex: 1 }}>
                                    <Chart data={mockData1} timeframe="1d" chartType={currentChartType} />
                                </View>
                            </View>
                        )}
                    </View>
                </View>

                {/* OrderBook */}
                <OrderBookChart 
                    orders={{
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
                    }} 
                    canvasWidth={width} 
                    canvasHeight={height / 3} 
                />

                <Pressable 
                    onPress={() => {}} 
                    style={({ pressed }) => pressed ? styles.addButtonPressed : styles.addButton}
                >
                    <Text style={styles.addButtonText}>+ add to workspace</Text>
                </Pressable>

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
