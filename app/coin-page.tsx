import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SvgUri } from "react-native-svg";
import { Indikators } from "../assets/svg/indicators";
import { Settings } from "../assets/svg/settings";
import { Chart } from "../components/ui/charts/Chart";
import { OrderBookChart } from "../components/ui/charts/orderBookChart";
import { ChartType, DropdownChartType } from "../components/ui/dropdown/dropdownChartType";
import { DropDownTimeFrame } from "../components/ui/dropdown/dropdownTimeFrame";
import { ModalChartSettings } from "../components/ui/modals/chartSettings";
import { TapBarInCoinPage } from "../components/ui/tabBars/tapBarInCoinPage";
import { CandleDataset } from "../dto/dto";
import { useTradingPairStore } from "../store/useTradingPairStore";
import { useVisitbeChartSettingsModal } from "../store/useVisibleChartSettingsModal";


export const generateMockData = (intervalSeconds: number, count: number): CandleDataset[] => {
    const startTime = 1704101400; // 09:30:00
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

// Использование
const mockData1s = generateMockData(1, 100);
const mockData1 = generateMockData(60, 100);
const mockData1h = generateMockData(3600, 100);
const styles = StyleSheet.create({
    container: {
        alignSelf: "center",
        width: "90%",
        marginTop: "50%"
    },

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
      paddingTop: 48
    },

    settingsBar: {
      display: "flex",
      flexDirection: "row",
      justifyContent: "space-between"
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


})

enum Chapters {
  CHART,
  TA,
};




const CoinPage = () => {
  const widht = useWindowDimensions().width;
  const height = useWindowDimensions().height;

  const exchange = "Binance"

  const coinParagraph = "Bitcoin (BTC) is the first decentralized digital currency (cryptocurrency), created in 2009 by Satoshi Nakamoto, operating without a central bank or administrator. It uses blockchain technology to securely store transactions on an open ledger, enabling peer-to-peer payments without intermediaries, with a limited supply of 21 million coins."


  const traidingPair = useTradingPairStore().tradingPair;
  const base_quotes_currency = useTradingPairStore().traidingPairSvgUrls;

  const setVisibleChartSettingsModal = useVisitbeChartSettingsModal().setModalVisible

  const [chapter, setChapter] = useState(0)

  const [currentChartType, setCurrentChartType] = useState<ChartType>(ChartType.JAPANESE_CANDLES);
  
  const handleChartTypeChange = (type: ChartType) => {
      setCurrentChartType(type);
      console.log("Выбранный тип графика в родителе:", type);
  };


  const color = mockData1[mockData1.length - 1].close > mockData1[mockData1.length - 1].open ? "#4ebe19" : "#921f1f"
  return (
      <GestureHandlerRootView>
      <ScrollView style={{backgroundColor: "#0a0c10", flex: 1, position: "relative"}}>
          <View style={styles.header}>
            <View style={{display: "flex", flexDirection: "row", justifyContent: "space-around"}}>
              <SvgUri uri={base_quotes_currency.base_currency} height={40} width={40}/>
              <Text style={styles.traidingPair}>{traidingPair}</Text>
            </View>

            <View style={{alignSelf: "center"}}>
              <Text style={{color: color, fontSize: 20}}>{String(mockData1[mockData1.length - 1].close.toFixed(2))}</Text>
              <Text style={{color: "#FFF", fontSize: 18}}>≈0.99 USD</Text>
            </View>
          </View>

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

          <Chart data={mockData1} timeframe="1d" chartType={currentChartType}/>

    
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
            canvasWidth={widht} 
            canvasHeight={height/3} 
          />
              <Pressable onPress={() => {}} style={({ pressed }) => [
                    { backgroundColor: pressed ? 'rgba(47, 133, 20, 0.42)' : '#ffffff00' },
                    { borderRadius: 5 },
                    { padding: 10 },
                  ]}>
                    <Text style={{color: "#FFF", textAlign: "center", fontFamily: "MyCustomFont", fontSize: 15}}>+ add to workspace</Text>
              </Pressable>

          <View style={{backgroundColor: "#14181f",  marginBottom: 130, padding: 15, borderRadius: 25}}>
            <Text style={{color: "#FFF", fontFamily: "MyCustomFont", fontSize: 30}}>Info</Text>
            <Text style={{color: "#FFF", fontFamily: "MyCustomFont" }}>{coinParagraph}</Text>
          </View>
        <ModalChartSettings/>
        </ScrollView>
        <TapBarInCoinPage setState={setChapter}/>
        </GestureHandlerRootView>

    );
}

export default CoinPage;
