import { Header } from "@/components/ui/header/header";
import { HistoryView } from "@/components/ui/history/history";
import { ScrollView, View } from "react-native";

function InvestmentBag() {
    return(
        <View>
            <Header />
            <ScrollView>
                <HistoryView />
            </ScrollView>
        </View>
    )
}

export default InvestmentBag;
