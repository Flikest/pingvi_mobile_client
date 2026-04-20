import { CandlesticChart } from "@/assets/svg/candlestickChart";
import { Indikators } from "@/assets/svg/indicators";
import { Settings } from "@/assets/svg/settings";
import { CandleChart } from "@/components/ui/charts/candlesChart";
import { OrderBookChart } from "@/components/ui/charts/orderBookChart";
import { ModalChartSettings } from "@/components/ui/modals/chartSettings";
import { CandleDataset } from "@/dto/dto";
import { useTradingPairStore } from "@/store/useTradingPairStore";
import { useVisitbeChartSettingsModal } from "@/store/useVisibleChartSettingsModal";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SvgUri } from "react-native-svg";


const mockData: CandleDataset[] = [
    { time: 1704101400, open: 100.00, close: 102.50, high: 102.80, low: 99.80 },   // 09:30
    { time: 1704101700, open: 102.50, close: 104.20, high: 104.50, low: 102.30 },   // 09:35
    { time: 1704102000, open: 104.20, close: 105.80, high: 106.00, low: 104.00 },   // 09:40
    { time: 1704102300, open: 105.80, close: 105.85, high: 106.50, low: 105.20 },   // 09:45
    { time: 1704102600, open: 105.85, close: 105.80, high: 106.20, low: 105.10 },   // 09:50
    { time: 1704102900, open: 105.80, close: 105.95, high: 106.10, low: 105.50 },   // 09:55
    { time: 1704103200, open: 105.95, close: 105.88, high: 106.15, low: 105.60 },   // 10:00
    { time: 1704103500, open: 105.88, close: 102.50, high: 106.00, low: 102.30 },   // 10:05
    { time: 1704103800, open: 102.50, close: 102.48, high: 103.00, low: 102.20 },   // 10:10
    { time: 1704104100, open: 102.48, close: 102.52, high: 102.90, low: 102.10 },   // 10:15
    { time: 1704104400, open: 102.52, close: 102.45, high: 102.70, low: 102.30 },   // 10:20
    { time: 1704104700, open: 102.45, close: 102.60, high: 102.80, low: 102.35 },   // 10:25
    { time: 1704105000, open: 102.60, close: 106.50, high: 106.80, low: 102.40 },   // 10:30
    { time: 1704105300, open: 106.50, close: 106.80, high: 107.20, low: 106.30 },   // 10:35
    { time: 1704105600, open: 106.82, close: 106.60, high: 106.95, low: 106.40 },   // 10:40
    { time: 1704105900, open: 106.60, close: 106.62, high: 107.50, low: 106.20 },   // 10:45
    { time: 1704106200, open: 106.62, close: 106.58, high: 107.00, low: 106.10 },   // 10:50
    { time: 1704106500, open: 106.58, close: 106.70, high: 106.90, low: 106.30 },   // 10:55
    { time: 1704106800, open: 106.70, close: 106.65, high: 106.95, low: 106.40 },   // 11:00
    { time: 1704107100, open: 106.65, close: 106.80, high: 107.00, low: 106.50 },   // 11:05
    { time: 1704107400, open: 106.80, close: 106.75, high: 107.10, low: 106.45 },   // 11:10
    { time: 1704107700, open: 106.75, close: 110.50, high: 111.00, low: 106.60 },   // 11:15
    { time: 1704108000, open: 110.50, close: 108.20, high: 110.80, low: 108.00 },   // 11:20
    { time: 1704108300, open: 108.20, close: 108.15, high: 108.90, low: 107.80 },   // 11:25
    { time: 1704108600, open: 108.15, close: 107.50, high: 108.30, low: 107.20 },   // 11:30
    { time: 1704108900, open: 107.50, close: 110.00, high: 110.20, low: 107.30 },   // 11:35
    { time: 1704109200, open: 110.00, close: 110.05, high: 110.80, low: 109.50 },   // 11:40
    { time: 1704109500, open: 110.05, close: 109.95, high: 110.40, low: 109.30 },   // 11:45
    { time: 1704109800, open: 109.95, close: 110.10, high: 110.30, low: 109.70 },   // 11:50
    { time: 1704110100, open: 110.10, close: 109.90, high: 110.25, low: 109.60 },   // 11:55
    { time: 1704110400, open: 109.90, close: 110.05, high: 110.35, low: 109.75 },   // 12:00
    { time: 1704110700, open: 110.05, close: 109.95, high: 110.20, low: 109.65 },   // 12:05
    { time: 1704111000, open: 109.95, close: 112.50, high: 113.00, low: 109.50 },   // 12:10
    { time: 1704111300, open: 112.50, close: 110.20, high: 113.20, low: 109.80 },   // 12:15
    { time: 1704111600, open: 110.20, close: 110.18, high: 111.00, low: 109.80 },   // 12:20
    { time: 1704111900, open: 110.18, close: 110.22, high: 110.90, low: 109.70 },   // 12:25
    { time: 1704112200, open: 110.22, close: 110.20, high: 111.10, low: 109.60 },   // 12:30
    { time: 1704112500, open: 110.20, close: 112.00, high: 112.30, low: 110.00 },   // 12:35
    { time: 1704112800, open: 112.00, close: 113.50, high: 113.80, low: 111.80 },   // 12:40
    { time: 1704113100, open: 113.50, close: 115.20, high: 115.50, low: 113.20 },   // 12:45
    { time: 1704113400, open: 115.20, close: 115.15, high: 116.00, low: 114.50 },   // 12:50
    { time: 1704113700, open: 115.15, close: 114.50, high: 115.30, low: 114.20 },   // 12:55
    { time: 1704114000, open: 114.50, close: 114.48, high: 115.00, low: 114.00 },   // 13:00
    { time: 1704114300, open: 114.48, close: 115.80, high: 116.20, low: 113.50 },   // 13:05
    { time: 1704114600, open: 115.80, close: 115.70, high: 116.10, low: 115.30 },   // 13:10
    { time: 1704114900, open: 115.70, close: 115.90, high: 116.30, low: 115.40 },   // 13:15
    { time: 1704115200, open: 115.90, close: 115.80, high: 116.20, low: 115.50 },   // 13:20
    { time: 1704115500, open: 115.80, close: 112.00, high: 116.00, low: 111.50 },   // 13:25
    { time: 1704115800, open: 112.00, close: 112.05, high: 112.80, low: 111.20 },   // 13:30
    { time: 1704116100, open: 112.05, close: 111.95, high: 112.60, low: 111.10 },   // 13:35
    { time: 1704116400, open: 111.95, close: 114.50, high: 114.80, low: 111.50 },   // 13:40
    { time: 1704116700, open: 114.50, close: 116.20, high: 116.50, low: 114.20 },   // 13:45
    { time: 1704117000, open: 116.20, close: 116.25, high: 117.00, low: 115.80 },   // 13:50
    { time: 1704117300, open: 116.25, close: 116.18, high: 117.20, low: 115.70 },   // 13:55
    { time: 1704117600, open: 116.18, close: 115.50, high: 116.40, low: 115.20 },   // 14:00
    { time: 1704117900, open: 115.50, close: 115.45, high: 116.00, low: 115.00 },   // 14:05
    { time: 1704118200, open: 115.45, close: 115.60, high: 115.90, low: 115.10 },   // 14:10
    { time: 1704118500, open: 115.60, close: 115.55, high: 115.95, low: 115.20 },   // 14:15
    { time: 1704118800, open: 115.55, close: 115.50, high: 115.85, low: 115.15 },   // 14:20
    { time: 1704119100, open: 115.50, close: 115.48, high: 115.80, low: 115.10 },   // 14:25
    { time: 1704119400, open: 115.48, close: 115.52, high: 115.88, low: 115.12 },   // 14:30
    { time: 1704119700, open: 115.52, close: 115.49, high: 115.82, low: 115.08 },   // 14:35
    { time: 1704120000, open: 115.49, close: 115.51, high: 115.86, low: 115.14 },   // 14:40
    { time: 1704120300, open: 115.51, close: 115.47, high: 115.79, low: 115.11 },   // 14:45
    { time: 1704120600, open: 115.47, close: 115.53, high: 115.87, low: 115.13 },   // 14:50
    { time: 1704120900, open: 115.53, close: 115.50, high: 115.84, low: 115.09 },   // 14:55
    { time: 1704121200, open: 115.50, close: 115.54, high: 115.89, low: 115.15 },   // 15:00
    { time: 1704121500, open: 115.54, close: 115.46, high: 115.77, low: 115.07 },   // 15:05
    { time: 1704121800, open: 115.46, close: 115.52, high: 115.85, low: 115.12 },   // 15:10
    { time: 1704122100, open: 115.52, close: 115.49, high: 115.81, low: 115.10 },   // 15:15
    { time: 1704122400, open: 115.49, close: 115.51, high: 115.83, low: 115.14 },   // 15:20
    { time: 1704122700, open: 115.51, close: 115.48, high: 115.76, low: 115.08 },   // 15:25
    { time: 1704123000, open: 115.48, close: 115.55, high: 115.90, low: 115.16 },   // 15:30
    { time: 1704123300, open: 115.55, close: 115.47, high: 115.78, low: 115.09 },   // 15:35
    { time: 1704123600, open: 115.47, close: 115.53, high: 115.86, low: 115.13 },   // 15:40
    { time: 1704123900, open: 115.53, close: 115.50, high: 115.82, low: 115.11 },   // 15:45
    { time: 1704124200, open: 115.50, close: 115.52, high: 115.84, low: 115.15 },   // 15:50
    { time: 1704124500, open: 115.52, close: 115.49, high: 115.79, low: 115.10 },   // 15:55
    { time: 1704124800, open: 115.49, close: 115.51, high: 115.85, low: 115.14 },   // 16:00
    { time: 1704125100, open: 115.51, close: 115.48, high: 115.77, low: 115.08 },   // 16:05
    { time: 1704125400, open: 115.48, close: 115.54, high: 115.88, low: 115.15 },   // 16:10
    { time: 1704125700, open: 115.54, close: 115.50, high: 115.81, low: 115.12 },   // 16:15
    { time: 1704126000, open: 115.50, close: 115.53, high: 115.86, low: 115.16 },   // 16:20
    { time: 1704126300, open: 115.53, close: 115.47, high: 115.75, low: 115.07 },   // 16:25
    { time: 1704126600, open: 115.47, close: 111.55, high: 116.89, low: 108.14 }    // 16:30
];

// заменить на вызов к api
const coinParagraph = "Bitcoin (BTC) is the first decentralized digital currency (cryptocurrency), created in 2009 by Satoshi Nakamoto, operating without a central bank or administrator. It uses blockchain technology to securely store transactions on an open ledger, enabling peer-to-peer payments without intermediaries, with a limited supply of 21 million coins."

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
      paddingTop: 60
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


const CoinPage = () => {
  const widht = useWindowDimensions().width;
  const height = useWindowDimensions().height;

  // заменить на вызов к апи
  const exchange = "Binance"
  const period = "1week"

  const traidingPair = useTradingPairStore().tradingPair;
  const base_quotes_currency = useTradingPairStore().traidingPairSvgUrls;

  const setVisibleChartSettingsModal = useVisitbeChartSettingsModal().setModalVisible


  const color = mockData[mockData.length - 1].close > mockData[mockData.length - 1].open ? "#4ebe19" : "#921f1f"
  return (
      <GestureHandlerRootView>
      <ScrollView style={{backgroundColor: "#0a0c10"}}>
          <View style={styles.header}>
            <View style={{display: "flex", flexDirection: "row", justifyContent: "space-around"}}>
              <SvgUri uri={base_quotes_currency.base_currency} height={40} width={40}/>
              <Text style={styles.traidingPair}>{traidingPair}</Text>
            </View>

            <View style={{alignSelf: "center"}}>
              <Text style={{color: color, fontSize: 20}}>{String(mockData[mockData.length - 1].close)}</Text>
              <Text style={{color: "#FFF", fontSize: 18}}>≈0.99 USD</Text>
            </View>
          </View>

          <View style={styles.settingsBar}>
            <View style={styles.settingsBarInfo}>
              <Pressable onPress={() => {}} style={({ pressed }) => [
                { backgroundColor: pressed ? 'rgba(255, 255, 255, 0.42)' : '#ffffff00' },
                { borderRadius: 5 },
                { padding: 10 },
              ]}>
                <Text style={styles.settingsBarText}>{exchange} </Text>  
              </Pressable>
              <Pressable onPress={() => setVisibleChartSettingsModal(true)} style={({ pressed }) => [
                { backgroundColor: pressed ? 'rgba(255, 255, 255, 0.42)' : '#ffffff00' },
                { borderRadius: 5 },
                { padding: 10 },
              ]}>
                <Text style={styles.settingsBarText}>{period}</Text>
              </Pressable>
            </View>

            <View style={styles.settingsBarInfo}>
              <Pressable onPress={() => {}} style={({ pressed }) => [
                { backgroundColor: pressed ? 'rgba(255, 255, 255, 0.42)' : '#ffffff00' },
                { borderRadius: 5 },
                { padding: 10 },
              ]}>
                <CandlesticChart/>
              </Pressable>
            </View>

            <View style={styles.settingsBarInfo}>
              <Pressable onPress={() => {}} style={({ pressed }) => [
                { backgroundColor: pressed ? 'rgba(255, 255, 255, 0.42)' : '#ffffff00' },
                { borderRadius: 5 },
                { padding: 10 },
              ]}>
                <Indikators/>
              </Pressable>
            </View>

            <View style={styles.settingsBarInfo}>
              <Pressable onPress={() => setVisibleChartSettingsModal(true)} style={({ pressed }) => [
                { backgroundColor: pressed ? 'rgba(255, 255, 255, 0.42)' : '#ffffff00' },
                { borderRadius: 5 },
                { padding: 10 },
              ]}>
                <Settings/>
              </Pressable>
            </View>
          </View>

          <CandleChart data={mockData} />

    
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

          <View style={{backgroundColor: "#14181f", padding: 15, borderRadius: 25}}>
            <Text style={{color: "#FFF", fontFamily: "MyCustomFont", fontSize: 30}}>Info</Text>
            <Text style={{color: "#FFF", fontFamily: "MyCustomFont"}}>{coinParagraph}</Text>
          </View>
        <ModalChartSettings/>
        </ScrollView>
        </GestureHandlerRootView>

    );
}

export default CoinPage;
