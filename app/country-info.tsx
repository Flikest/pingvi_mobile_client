import { Header } from "@/components/ui/header/header"
import { InflationMap } from "@/components/ui/inflationMap/inflationMap"
import { ScrollView, View } from "react-native"

function CountryInfo(){
    return(
        <ScrollView>
            {/* Уровень инфляции */}
            <View>
                <Header/>
                <InflationMap />
            </View>
        </ScrollView>
    )
}

export default CountryInfo
