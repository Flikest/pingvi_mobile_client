import { YourAsset } from "@/dto/dto";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { AssetCard } from "../assetCard/assetCard";

const yourAssetsStyle = StyleSheet.create({
    mainContainer: {
        flex: 1,
        backgroundColor: '#0a0c10',
    },

    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 24,
    },

    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 100,
    },

    emptyStateText: {
        fontSize: 14,
        color: '#8b8f9c',
        textAlign: 'center',
        fontFamily: 'MyCustomFont',
    },
    title: {
        fontFamily: "MyCustomFont",
        textTransform: "uppercase",
        textAlign: "center",
        color: "#FFFF",
        fontSize: 30
    },
});


// TODO: заменить на вызов к api
const assets: YourAsset[] = [
    {
        name: "Bitcoin",
        logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
        purchase_price: 1292.8,
        price_now: 2000.8,
        api_url: "blablalbalba",
        qty: 2.5,
        profit_and_loss_statement: 1770,
        change: 54.8,
    },
    {
        name: "Ethereum",
        logo: "https://www.bybit.com/bycsi-root/app/assets/token/ae104848bc4dfbd1458d846211b3f9d0.svg",
        purchase_price: 734.2,
        price_now: 634.4,
        api_url: "blablalbalba",
        qty: 5.2,
        profit_and_loss_statement: -518.96,
        change: -13.6,
    },
    {
        name: "Solana",
        logo: "https://www.bybit.com/bycsi-root/app/assets/token/35f334c6ccb15a892e2d58794ab141ab.svg",
        purchase_price: 113.4,
        price_now: 98.0,
        api_url: "blablalbalba",
        qty: 12.8,
        profit_and_loss_statement: -197.12,
        change: -13.6,
    },
    {
        name: "Hamster Kombat",
        logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
        purchase_price: 0.854842,
        price_now: 0.123553,
        api_url: "blablalbalba",
        qty: 1500,
        profit_and_loss_statement: -1096.93,
        change: -85.5,
    },
];

export function YourAssets() {
    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = () => {
        setRefreshing(true);
        setTimeout(() => setRefreshing(false), 1500);
    };

    return (
        <ScrollView style={yourAssetsStyle.mainContainer}>
            <Text style={yourAssetsStyle.title}>your assets</Text>
            <ScrollView 
                showsVerticalScrollIndicator={false}
                contentContainerStyle={yourAssetsStyle.scrollContent}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#8b8f9c"
                        colors={["#4ecdc4"]}
                        progressBackgroundColor="#14181f"
                    />
                }
            >
                {assets.length === 0 ? (
                    <View style={yourAssetsStyle.emptyState}>
                        <Text style={yourAssetsStyle.emptyStateText}>
                            No assets yet
                        </Text>
                    </View>
                ) : (
                    assets.map((asset: YourAsset) => (
                        <AssetCard
                            key={asset.name}
                            {...asset}
                        />
                    ))
                )}
            </ScrollView>
        </ScrollView>
    );
}
