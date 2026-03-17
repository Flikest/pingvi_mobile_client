import { Asset } from "@/dto/dto";
import { Link } from "expo-router";
import { Image, StyleSheet, Text, View } from "react-native";

const assetCardStyle = StyleSheet.create({
    assetCardContainer: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "flex-start",
        margin: 2,
        maxHeight: "30%",
        backgroundColor: "#14181f",
        borderRadius: 25,
        borderWidth: 5,
        borderColor: "#14181f"
    },

    image: {
        alignSelf: "center",
        width: 40,
        height: 40,
        marginLeft: 10
    },

    assetInfo: {
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end"
    },

    valetName: {
        marginLeft: 5,
        color:"white",
        fontWeight: "bold",
    },

   price: {
    color: "#31b416",
    marginLeft: 5,
   }
})

export function AssetCard(asset: Asset){
    return (
            <Link href="/coin-page">
            <View style={assetCardStyle.assetCardContainer}>
                    <Image
                        source={{uri: asset.logo}}
                        style={assetCardStyle.image}
                    />

                <View style={assetCardStyle.assetInfo}>
                    <Text style={assetCardStyle.valetName}>{asset.name}</Text>
                    <Text style={assetCardStyle.price}>{asset.purchase_price}</Text>
                </View>
            </View>
            </Link>
    )
}
