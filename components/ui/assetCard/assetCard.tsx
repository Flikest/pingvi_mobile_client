import { Link } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SvgUri } from "react-native-svg";
import { YourAsset } from "../../../dto/dto";
import { BezierCurve } from "../charts/bezierCurve";

// TODO: перенести в другой файл
export const truncateName = (name: string, maxLength: number = 12) => {
    if (name.length <= maxLength) return name;
    return name.substring(0, maxLength) + "…";
};

const assetCardStyle = StyleSheet.create({
    cardWrapper: {
        marginBottom: 8,
        borderRadius: 20,
        backgroundColor: '#14181f',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },

    cardContent: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
    },

    leftSection: {
        flex: 1,
    },

    assetContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },

    logoContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },

    assetName: {
        fontSize: 16,
        color: '#ffffff',
        fontWeight: '600',
        fontFamily: 'MyCustomFont',
        letterSpacing: 0.3,
        marginBottom: 2,
    },

    purchaseInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },

    purchaseLabel: {
        fontSize: 10,
        color: '#8b8f9c',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        fontFamily: 'MyCustomFont',
    },

    purchasePrice: {
        fontSize: 12,
        color: '#8b8f9c',
        fontWeight: '500',
        fontFamily: 'MyCustomFont',
    },

    priceRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 8,
        marginBottom: 6,
    },

    currentPrice: {
        fontSize: 20,
        color: '#ffffff',
        fontWeight: '700',
        letterSpacing: -0.5,
        fontFamily: 'MyCustomFont',
    },

    changeBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 10,
    },

    changeText: {
        fontSize: 12,
        fontWeight: '600',
        fontFamily: 'MyCustomFont',
    },

    statsRow: {
        flexDirection: 'row',
        gap: 12,
    },

    stat: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 4,
    },

    statLabel: {
        fontSize: 10,
        color: '#8b8f9c',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        fontFamily: 'MyCustomFont',
    },

    statValue: {
        fontSize: 12,
        color: '#ffffff',
        fontWeight: '500',
        fontFamily: 'MyCustomFont',
    },

    rightSection: {
        marginLeft: 12,
    },

    graphContainer: {
        width: 90,
        height: 52,
        justifyContent: 'center',
        alignItems: 'center',
    },
});

const formatPrice = (price: number) => {
    if (price < 0.01) return price.toFixed(6);
    if (price < 1) return price.toFixed(4);
    if (price < 1000) return price.toFixed(2);
    if (price < 1000000) return price.toFixed(0);
    return (price / 1000000).toFixed(1) + "M";
};

export function AssetCard(asset: YourAsset) {
    const isPositive = asset.change >= 0;
    const changeColor = isPositive ? "#4ecdc4" : "#ff6b6b";
    const changeBgColor = isPositive ? "rgba(78, 205, 196, 0.1)" : "rgba(255, 107, 107, 0.1)";
    

    // TODO: заменить на данные из api
    const priceHistory = [asset.purchase_price, asset.price_now];
    for (let i = 1; i <= 3; i++) {
        const progress = i / 4;
        const price = asset.purchase_price + (asset.price_now - asset.purchase_price) * progress;
        priceHistory.splice(i, 0, price);
    }

    return (
        <Link href={`/coin-page?name=${asset.name}`} asChild>
            <TouchableOpacity activeOpacity={0.7}>
                <View style={assetCardStyle.cardWrapper}>
                    <View style={assetCardStyle.cardContent}>
                        <View style={assetCardStyle.leftSection}>
                            <View style={assetCardStyle.assetContainer}>
                                <View style={assetCardStyle.logoContainer}>
                                    <SvgUri uri={asset.logo} width={28} height={28} />
                                </View>
                                <View>
                                    <Text style={assetCardStyle.assetName}>
                                        {truncateName(asset.name)}
                                    </Text>
                                    <View style={assetCardStyle.purchaseInfo}>
                                        <Text style={assetCardStyle.purchaseLabel}>entry</Text>
                                        <Text style={assetCardStyle.purchasePrice}>
                                            ${formatPrice(asset.purchase_price)}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                            
                            <View style={assetCardStyle.priceRow}>
                                <Text style={assetCardStyle.currentPrice}>
                                    ${formatPrice(asset.price_now)}
                                </Text>
                                <View style={[assetCardStyle.changeBadge, { backgroundColor: changeBgColor }]}>
                                    <Text style={[assetCardStyle.changeText, { color: changeColor }]}>
                                        {isPositive ? "+" : ""}{asset.change.toFixed(2)}%
                                    </Text>
                                </View>
                            </View>
                            
                            <View style={assetCardStyle.statsRow}>
                                <View style={assetCardStyle.stat}>
                                    <Text style={assetCardStyle.statLabel}>P&L</Text>
                                    <Text style={[assetCardStyle.statValue, { color: changeColor }]}>
                                        {asset.profit_and_loss_statement >= 0 ? "+" : ""}
                                        ${formatPrice(Math.abs(asset.profit_and_loss_statement))}
                                    </Text>
                                </View>
                                <View style={assetCardStyle.stat}>
                                    <Text style={assetCardStyle.statLabel}>QTY</Text>
                                    <Text style={assetCardStyle.statValue}>
                                        {asset.qty}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <View style={assetCardStyle.rightSection}>
                            <View style={assetCardStyle.graphContainer}>
                                <BezierCurve
                                    priceArray={priceHistory}
                                    width={82}
                                    height={48}
                                    background="transparent"
                                    strokeWidth={2}
                                    showCursor={false}
                                    showArea={false}
                                    showLegend={false}
                                />
                            </View>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        </Link>
    );
}
