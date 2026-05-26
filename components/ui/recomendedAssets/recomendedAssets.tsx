import { RecomendedAsset } from "@/dto/dto";
import { Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SvgUri } from "react-native-svg";
import { truncateName } from "../assetCard/assetCard";
import { BezierCurve } from "../charts/bezierCurve";

const { width: screenWidth } = Dimensions.get('window');

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#0a0c10',
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 16,
        marginBottom: 100
    },

    scrollContent: {
        paddingBottom: 24,
        gap: 16,
    },

    title: {
        fontFamily: "MyCustomFont",
        textTransform: "uppercase",
        color: "#ffffff",
        fontSize: 20,
        fontWeight: '600',
        textAlign: "center",
        letterSpacing: 0.5,
        marginBottom: 24,
        opacity: 0.9,
    },

    card: {
        backgroundColor: '#14181f',
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },

    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
    },

    assetInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        flex: 1,
    },

    logoContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },

    assetName: {
        fontSize: 18,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
        letterSpacing: 0.3,
        textTransform: 'uppercase',
    },

    priceContainer: {
        alignItems: 'flex-end',
    },

    currentPrice: {
        fontSize: 18,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        fontWeight: '600',
    },

    priceLabel: {
        fontSize: 10,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginTop: 4,
    },

    forecastContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
        paddingVertical: 12,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
    },

    forecastLabel: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },

    forecastValue: {
        fontSize: 20,
        fontFamily: 'MyCustomFont',
        fontWeight: '600',
    },

    chartContainer: {
        marginBottom: 20,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
    },

    button: {
        backgroundColor: 'transparent',
        borderRadius: 30,
        paddingVertical: 14,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(194, 165, 33, 0.4)',
    },

    buttonText: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#c2a521',
        fontWeight: '600',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
});

const randomArray = Array.from({ length: 30 }, () => Math.floor(Math.random() * 100) + 1);

export function RecomendedAssets() {
    //заменить на вызов к api 
    const data: RecomendedAsset[] = [
        {
            asset: {
              name: "hamster combat bombat huembatewrqwerqewreqwreqwrqewrqwer",
              logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
              price_now: 2001.935,
              api_url: "апи байбита например"
            },
            forecast: 58
        },
        {
          asset: {
            name: "btc",
            logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
            price_now: 2001.935,
            api_url: "апи байбита например"
          },
          forecast: 58
        },
        {
          asset: {
            name: "btc",
            logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
            price_now: 2001.935,
            api_url: "апи байбита например"
          },
          forecast: -58
        },
        {
          asset: {
            name: "btc",
            logo: "https://www.bybit.com/bycsi-root/app/assets/token/62942131f968981af06a885a79f864ba.svg",
            price_now: 2001.935,
            api_url: "апи байбита например"
          },
          forecast: 58
        },
    ]

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Recommended assets</Text>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {data.map((item, index) => (
                    <RecomendedAssetCard key={index} recomendedAsset={item} />
                ))}
            </ScrollView>
        </View>
    );
}

function RecomendedAssetCard({ recomendedAsset }: { recomendedAsset: RecomendedAsset }) {
    const { asset, forecast } = recomendedAsset;
    
    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('ru-RU', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(price);
    };

    const getForecastColor = () => {
        if (forecast > 0) return '#4ecdc4';
        if (forecast < 0) return '#ff6b6b';
        return '#8b8f9c';
    };

    const getForecastSign = () => {
        if (forecast > 0) return '+';
        if (forecast < 0) return '';
        return '';
    };

    const chartWidth = screenWidth - 72;

    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.assetInfo}>
                    <View style={styles.logoContainer}>
                        <SvgUri 
                            uri={asset.logo} 
                            width={28} 
                            height={28}
                        />
                    </View>
                    <Text style={styles.assetName}>{truncateName(asset.name)}</Text>
                </View>
                
                <View style={styles.priceContainer}>
                    <Text style={styles.currentPrice}>${formatPrice(asset.price_now)}</Text>
                    <Text style={styles.priceLabel}>current price</Text>
                </View>
            </View>

            <View style={styles.forecastContainer}>
                <Text style={styles.forecastLabel}>forecast</Text>
                <Text style={[styles.forecastValue, { color: getForecastColor() }]}>
                    {getForecastSign()}{forecast}%
                </Text>
            </View>

            <View style={styles.chartContainer}>
                <BezierCurve
                    priceArray={randomArray}
                    width={chartWidth}
                    height={58}
                    background={"transparent"}
                />
            </View>

            <TouchableOpacity style={styles.button} activeOpacity={0.7}>
                <Text style={styles.buttonText}>View details</Text>
            </TouchableOpacity>
        </View>
    );
}
