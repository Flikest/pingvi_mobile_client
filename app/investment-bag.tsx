import { Header } from "@/components/ui/header/header";
import { HistoryView } from "@/components/ui/history/history";
import { ScrollView, StyleSheet, Text, View } from "react-native";

const style = StyleSheet.create({
    history: {
        height: "60%",
    },

    graphikInfo: {
        fontFamily: "MyCustomFont",
        fontSize: 32,
        textAlign: "center",
    }
})

function InvestmentBag() {
    return(
        <ScrollView>
            <Header />

            <View >
                <Text style={style.graphikInfo}>Здесь будет график, который будет показывать динамику ваших активов в сумме за все вермя</Text>    
            </View>

            <ScrollView style={style.history}>
                <HistoryView />
            </ScrollView>
        </ScrollView>
    )
}

export default InvestmentBag;
