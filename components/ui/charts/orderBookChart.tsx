import { OrderBookData, OrderBookEntry } from "@/dto/dto";
import { useTradingPairStore } from "@/store/useTradingPairStore";
import { Canvas, Group, Rect, useFont } from "@shopify/react-native-skia";
import { ScrollView, StyleSheet, Text, View } from "react-native";

const styles = StyleSheet.create({
    orderBookContainer: {

    },

    settings: {

    },

    info: {

    }
})


export function OrderBookChart(props: {
    orders: OrderBookData
    canvasWidth: number
    canvasHeight: number
}) {
    const font = useFont(require('@/assets/fonts/Eitai.otf'), 10);

    const tradingPair: string = useTradingPairStore().tradingPair

    const center: number = props.canvasWidth / 2;

    const padding = 1;

    const orderHeight = props.canvasHeight/2 + padding + padding

    const [baseAsset, quotation] = tradingPair.split("/")

    return(
        <View style={styles.orderBookContainer}>
            <View style={styles.settings}></View>
            <ScrollView>
                <View style={styles.info}>
                    { /* Bid */ }
                    <View >
                        <Text>Qty({`${baseAsset}`})</Text>
                        <Text>Price({`${quotation}`})</Text>
                    </View>

                    { /* Ask */ } 
                    <View>
                        <Text>Price({`${quotation}`})</Text>
                        <Text>Qty({`${baseAsset}`})</Text>
                    </View>
                </View>

                <Canvas></Canvas>
                    <Group>
                        {props.orders.bids.map((bid: OrderBookEntry, index: number) => {
                            return(
                                // order rect
                                <Rect 
                                    key={`bid-${index}`}
                                    x={center}
                                    y={orderHeight * index}
                                    width={center}
                                    height={orderHeight}
                                />
                            )
                        })}
                    </Group>

            </ScrollView>
        </View>
    )
}
