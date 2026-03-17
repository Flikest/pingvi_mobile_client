import { InvestBack } from "@/assets/svg/InvestBack";
import { Profile } from "@/assets/svg/profile";
import { Link } from "expo-router";
import { Image, StyleSheet, Text, View } from "react-native";

const headerStyles = StyleSheet.create({
    images: {
        width: 80,
        height: 80,
        alignSelf: "center",
        borderRadius: 0,
    },

    
    headerContainer: {
        display: "flex",
        paddingTop: 30,
        justifyContent: "space-around",
        backgroundColor: "#0a0c10",
        borderEndEndRadius: 25,
        borderStartEndRadius: 25,
        flexDirection: "row",
        position: "sticky",
        top: 0,
        zIndex: 1,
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
            <Link href={"/"}>
                <View>
                    <Image 
                        source={require("@/assets/images/PingVi.png")}
                        style={headerStyles.images}
                    />
                    <Text style={headerStyles.text}>PingVi</Text>
                </View>
            </Link>

            <Link href={"/investment-bag"}>
                <View>
                    <InvestBack/>
                    <Text style={headerStyles.text}>investment portfolio</Text>
                </View>
            </Link>

            <Link href={"/profile"}>
                <View>
                    <Profile />
                    <Text style={headerStyles.text}>profile</Text>
                </View>
            </Link>

        </View>
    )
}
