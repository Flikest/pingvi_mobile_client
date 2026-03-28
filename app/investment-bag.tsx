import { BezierCurve } from "@/components/ui/charts/bezierCurve";
import { Header } from "@/components/ui/header/header";
import { HistoryView } from "@/components/ui/history/history";
import { YourAssets } from "@/components/ui/yourAssets/yourAssets";
import { ScrollView, StyleSheet, Text, useWindowDimensions } from "react-native";

const style = StyleSheet.create({
    history: {
        height: "60%",
    },

    graphikInfo: {
        fontFamily: "MyCustomFont",
        fontSize: 32,
        textAlign: "center",
    },

    text: {
        color: "#FFF",
        fontFamily: "MyCustomFont",
        fontSize: 45,
        backgroundColor: "#0a0c10",
        textAlign: "center",
        paddingTop: 10
    }

})

const mockPrices: number[] = Array.from({ length: 100 }, () => 
  Number((Math.random() * 990 + 10).toFixed(2))
);

function InvestmentBag() {
    const width = useWindowDimensions().width
    const height = useWindowDimensions().height

    return(
        <ScrollView style={{backgroundColor: "#0a0c10"}}>
            <Header />

            <ScrollView style={style.history}>
                <Text style={style.text}>{`$${String(mockPrices.at(-1)).replace(".", ",")}`}</Text>
                <BezierCurve 
                    priceArray={mockPrices}
                    width={width} 
                    height={height/3} 
                    background="#0a0c10"
                />
                <YourAssets/>
                <HistoryView />
            </ScrollView>
        </ScrollView>
    )
}

export default InvestmentBag;
