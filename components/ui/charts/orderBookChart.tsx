import { OrderBookData, OrderBookEntry } from "@/dto/dto";
import { useTradingPairStore } from "@/store/useTradingPairStore";
import { Canvas, Group, Rect, Text as SkiaText, useFont } from "@shopify/react-native-skia";
import { ScrollView, StyleSheet, Text, View } from "react-native";

const styles = StyleSheet.create({
    orderBookContainer: {
        flex: 1,
    },

    settings: {

    },

    info: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "space-around",
        paddingVertical: 8,
        backgroundColor: '#0f1217',
    },

    text: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        color: '#fff',
    },

    qtyAndPrice: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "space-around",
        gap: 20,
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
    
    const orderHeight = props.canvasHeight / props.orders.bids.length;
    const [baseAsset, quotation] = tradingPair.split("/")

    const maxTotal = Math.max(
        ...props.orders.bids.map(b => b.total),
        ...props.orders.asks.map(a => a.total)
    );

    

    return(
        <View style={styles.orderBookContainer}>
            <View style={styles.settings}></View>
            <ScrollView>
                <View style={styles.info}>
                    <View style={styles.qtyAndPrice}>
                        <Text style={styles.text}>Qty({baseAsset})</Text>
                        <Text style={styles.text}>Price({quotation})</Text>
                    </View>
                    <View style={styles.qtyAndPrice}>
                        <Text style={styles.text}>Price({quotation})</Text>
                        <Text style={styles.text}>Qty({baseAsset})</Text>
                    </View>
                </View>

                <Canvas style={{width: props.canvasWidth, height: props.canvasHeight, backgroundColor: '#0a0c10'}}>
                    {/* Bid ордера (левая сторона) */}
                    <Group>
                        {props.orders.bids.map((bid: OrderBookEntry, index: number) => {
                            const barWidth = (bid.total / maxTotal) * center;
                            return(
                                <Group key={`bid-group-${index}`}>
                                    <Rect 
                                        key={`bid-${index}`}
                                        x={center - barWidth}
                                        y={orderHeight * index}
                                        width={barWidth}
                                        height={orderHeight - padding * 2}
                                        color={"#237437"}
                                    />
                                    <SkiaText 
                                        text={String(bid.quantity.toFixed(3))}
                                        font={font}
                                        x={0 + (center/100*5)}
                                        y={(index * orderHeight + orderHeight/2) + padding*2}
                                        color={"#ffff"}
                                    />

                                    <SkiaText
                                        text={String(bid.price.toFixed(3))}
                                        font={font}
                                        x={center - center/100*40}
                                        y={(index * orderHeight + orderHeight/2) + padding*2}
                                        color={"#ffff"}
                                    />

                                </Group>

                            )
                        })}
                    </Group>

                    {/* Ask ордера (правая сторона) - исправлено: используем asks, а не bids */}
                    <Group>
                        {props.orders.asks.map((ask: OrderBookEntry, index: number) => {
                            const barWidth = (ask.total / maxTotal) * center;
                            return(
                                <Group key={`ask-group-${index}`}>
                                    <Rect 
                                        key={`ask-${index}`}
                                        x={center}
                                        y={orderHeight * index}
                                        width={barWidth}
                                        height={orderHeight - padding * 2}
                                        color={"#33181D"}
                                    />

                                    <SkiaText 
                                        text={String(ask.price.toFixed(3))}
                                        font={font}
                                        x={center+(center/100)*5}
                                        y={(index * orderHeight + orderHeight/2) + padding*2}
                                        color={"#ffff"}
                                    />
                                    <SkiaText 
                                        text={String(ask.quantity.toFixed(3))}
                                        font={font}
                                        x={center * 2 - center / 100 * 25}
                                        y={(index * orderHeight + orderHeight/2) + padding*2}
                                        color={"#ffff"}
                                    />
                                </Group>
                            )
                        })}
                    </Group>
                    
                    {/* Соотношение цены покупки и цены продажи */}
                    <Group>
                        <Rect 
                            x={0}
                            y={props.canvasHeight}
                            height={50}
                            width={props.canvasWidth}
                            color={"#bdb21a"}
                         />
                    </Group>
                </Canvas>
            </ScrollView>
        </View>
    )
}
