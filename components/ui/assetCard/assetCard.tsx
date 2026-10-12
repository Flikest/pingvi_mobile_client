import { useSettings } from "@/hooks/useSettings";
import { Link } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SvgUri } from "react-native-svg";
import { YourAsset } from "../../../dto/dto";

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
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
        overflow: 'hidden',
    },

    // Цветная полоска слева — индикатор роста/падения
    accentBar: {
        position: 'absolute',
        left: 0,
        top: 12,
        bottom: 12,
        width: 3,
        borderTopRightRadius: 3,
        borderBottomRightRadius: 3,
    },

    cardContent: {
        paddingVertical: 14,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
    },

    // ЛЕВАЯ СЕКЦИЯ
    leftSection: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        minWidth: 0,
    },

    logoContainer: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },

    nameBlock: {
        flex: 1,
        minWidth: 0,
    },

    assetName: {
        fontSize: 16,
        color: '#ffffff',
        fontWeight: '600',
        fontFamily: 'MyCustomFont',
        letterSpacing: 0.3,
        marginBottom: 4,
    },

    purchaseInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },

    purchaseLabel: {
        fontSize: 10,
        color: '#6c7080',
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        fontFamily: 'MyCustomFont',
    },

    purchasePrice: {
        fontSize: 12,
        color: '#a8acb8',
        fontWeight: '500',
        fontFamily: 'MyCustomFont',
    },

    // ПРАВАЯ СЕКЦИЯ
    rightSection: {
        alignItems: 'flex-end',
        flexShrink: 0,
        marginLeft: 12,
    },

    currentPrice: {
        fontSize: 18,
        color: '#ffffff',
        fontWeight: '700',
        letterSpacing: -0.4,
        fontFamily: 'MyCustomFont',
        marginBottom: 8,
    },

    statsRow: {
        flexDirection: 'row',
        gap: 16,
    },

    stat: {
        alignItems: 'flex-end',
        gap: 2,
    },

    statLabel: {
        fontSize: 9,
        color: '#6c7080',
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        fontFamily: 'MyCustomFont',
    },

    statValue: {
        fontSize: 12,
        color: '#ffffff',
        fontWeight: '600',
        fontFamily: 'MyCustomFont',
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

    const { settings } = useSettings()

    const changeColor = isPositive ? settings.bullishBarColor : settings.bearishBarColor;

    return (
        <Link href={`/coin-page?name=${asset.name}`} asChild>
            <TouchableOpacity activeOpacity={0.7}>
                <View style={assetCardStyle.cardWrapper}>
                    <View
                        style={[
                            assetCardStyle.accentBar,
                            { backgroundColor: changeColor },
                        ]}
                    />

                    <View style={assetCardStyle.cardContent}>
                        <View style={assetCardStyle.leftSection}>
                            <View style={assetCardStyle.logoContainer}>
                                <SvgUri uri={asset.logo} width={28} height={28} />
                            </View>
                            <View style={assetCardStyle.nameBlock}>
                                <Text
                                    style={assetCardStyle.assetName}
                                    numberOfLines={1}
                                >
                                    {truncateName(asset.name)}
                                </Text>
                                <View style={assetCardStyle.purchaseInfo}>
                                    <Text style={assetCardStyle.purchaseLabel}>
                                        entry
                                    </Text>
                                    <Text style={assetCardStyle.purchasePrice}>
                                        ${formatPrice(asset.purchase_price)}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <View style={assetCardStyle.rightSection}>
                            <Text style={assetCardStyle.currentPrice}>
                                ${formatPrice(asset.price_now)}
                            </Text>

                            <View style={assetCardStyle.statsRow}>
                                <View style={assetCardStyle.stat}>
                                    <Text style={assetCardStyle.statLabel}>
                                        P&L
                                    </Text>
                                    <Text
                                        style={[
                                            assetCardStyle.statValue,
                                            { color: changeColor },
                                        ]}
                                    >
                                        {asset.profit_and_loss_statement >= 0
                                            ? "+"
                                            : ""}
                                        $
                                        {formatPrice(
                                            Math.abs(
                                                asset.profit_and_loss_statement
                                            )
                                        )}
                                    </Text>
                                </View>
                                <View style={assetCardStyle.stat}>
                                    <Text style={assetCardStyle.statLabel}>
                                        QTY
                                    </Text>
                                    <Text style={assetCardStyle.statValue}>
                                        {asset.qty}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        </Link>
    );
}
