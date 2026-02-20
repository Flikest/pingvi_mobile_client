import { InvestBack } from "@/assets/svg/InvestBack"
import { Profile } from "@/assets/svg/profile"
import { Image, StyleSheet, Text, View } from "react-native"

const headerStyles = StyleSheet.create({
    images: {
        width: 80,
        height: 80,
        alignSelf: "center",
        borderRadius: 0,
    },

    
    headerContainer: {
        display: "flex",
        justifyContent: "space-around",
        backgroundColor: "#1b1919",
        borderEndEndRadius: 25,
        borderStartEndRadius: 25,
        flexDirection: "row",
        position: "sticky",
        top: 0,
        zIndex: 1000,
    },

    text: {
        fontFamily: "sans",
        fontWeight: "bold",
        alignSelf: "center",
        color: "white"
    }
})

export function Header(){
    return(
        <View style={headerStyles.headerContainer}>
            <View>
                <Image 
                    source={require("@/assets/images/PingVi.png")}
                    style={headerStyles.images}
                />
                <Text style={headerStyles.text}>PingVi</Text>
            </View>

            <View>
                <InvestBack/>
                <Text style={headerStyles.text}>инвест портфель</Text>
            </View>

            <View>
                <Profile />
                <Text style={headerStyles.text}>профиль</Text>
            </View>

        </View>
    )
}
