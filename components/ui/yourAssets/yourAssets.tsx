import { Asset } from "@/dto/dto";
import { ScrollView, StyleSheet, Text } from "react-native";
import { AssetCard } from "../assetCard/assetCard";

const yourAssetsStyle = StyleSheet.create({
    yourAssetsContainer: {
        marginTop: 10,
        alignSelf: "center",
        width: "95%",
        maxHeight: 200,
        borderColor: "#1b1919",
        borderRadius: 25,
        backgroundColor: "#1b1919",
        borderWidth: 5,
    },

    assets: {
        paddingBottom: 10
    } 
})

const assets: Asset[] = [
    {
        name: "Bitcoin",
        logo: "https://pngicon.ru/file/uploads/zolotaja-moneta-bitcoin.png",
        purchase_price: 1292.8,
        api_url: "blablalbalba",
    },{
        name: "Ethereum",
        logo: "https://s2.coinmarketcap.com/static/img/coins/200x200/1027.png",
        purchase_price: 734.2,
        api_url: "blablalbalba",
    },
        {
            name: "Solana",
            logo: "https://static.vecteezy.com/system/resources/previews/024/239/838/non_2x/solana-sol-coin-free-png.png",
            purchase_price: 113.4,
            api_url: "blablalbalba",
        },
    {
        name: "HMSTR",
        logo: "https://img.cryptorank.io/coins/hamster_kombat1727340368581.png",
        purchase_price: 0.854842,
        api_url: "blablalbalba",
    },
]

export function YourAssets() {
    return (
        <ScrollView style={yourAssetsStyle.yourAssetsContainer}>
            {
                assets.length === 0
                ?
                    <Text>No assets yet :(</Text>
                :
                <ScrollView style={yourAssetsStyle.assets}>
                {
                    
                        assets.map((asset: Asset) => (
                            <AssetCard 
                            key={asset.name}
                            name={asset.name}
                            logo={asset.logo}
                            purchase_price={asset.purchase_price}
                            api_url={asset.api_url} />
                        ))
                }
                </ScrollView>
            }
    </ScrollView>
    )
}
