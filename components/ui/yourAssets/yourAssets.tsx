import { YourAsset } from "@/dto/dto";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { AssetCard } from "../assetCard/assetCard";

const yourAssetsStyle = StyleSheet.create({
    mainContainer: {
        flex: 1,
        backgroundColor: '#0a0c10',
        marginBottom: 90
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


export function YourAssets( props: {assets: YourAsset[]}) {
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
                {props.assets.length === 0 ? (
                    <View style={yourAssetsStyle.emptyState}>
                        <Text style={yourAssetsStyle.emptyStateText}>
                            No assets yet
                        </Text>
                    </View>
                ) : (
                    props.assets.map((asset: YourAsset) => (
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
