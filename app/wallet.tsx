import { Ionicons } from "@expo/vector-icons";
import { linkTo } from "expo-router/build/global-state/routing";
import React, { useEffect, useRef, useState } from "react";
import { BackHandler, Image, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BezierCurve } from "../components/ui/charts/bezierCurve";
import { Histograms } from "../components/ui/charts/histogram";
import { RingDiagram } from "../components/ui/charts/ringDiagram";
import { Header } from "../components/ui/header/header";
import { HistoryView } from "../components/ui/history/history";
import { ConnectExchangeModal } from "../components/ui/modals/connectExchange";
import { SearchAssetsModal } from "../components/ui/modals/searchAssets";
import { RecomendedAssets } from "../components/ui/recomendedAssets/recomendedAssets";
import { TapBarInInvestingBagPage } from "../components/ui/tabBars/tabBarInInvestingBagPage";
import { Trade } from "../components/ui/trade/trade";
import { WalletAccountSwitcher } from "../components/ui/walletAccount/walletAccountSwitcher";
import { YourAssets } from "../components/ui/yourAssets/yourAssets";
import { YourAsset } from "../dto/dto";
import { useWalletAccount } from "../hooks/useWalletAccount";
import { useHasSeedPhrase } from "../utils/seed/usehasSeedPhrase";

const style = StyleSheet.create({
    history: {
        height: "60%",
    },

    graphikInfo: {
        fontFamily: "MyCustomFont",
        fontSize: 32,
        textAlign: "center",
    },

    text: {
        color: "#FFF",
        fontFamily: "MyCustomFont",
        fontSize: 45,
        backgroundColor: "#0a0c10",
        textAlign: "center",
        paddingTop: 10
    },

    textInfographikType: {
        color: "#ffff",
        fontFamily: "MyCustomFont",
        fontSize: 10,
        textAlign: "center"
    },

    InfoGraphikTypeBar: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "space-evenly",
        marginTop: 10
    },
    
    infoGraphikTypeCard: {
        backgroundColor: "#8b8f9c56",
        borderRadius: 15,
        width: 50,
        height: 50
    },
    
    infoGraphikTypeCardSelected: {
        backgroundColor: "#8b8f9c",
        borderRadius: 15,
        width: 50,
        height: 50
    },

    sigma: {
        margin: "auto",
        padding: 0,
        fontSize: 30,
        color: "#fff",
        alignItems: "center"
    },

    donat: {
        margin: "auto",
        width: 30,
        height: 30,
        borderRadius: 50
    },

    indexText:{color: "#FFF", fontFamily: "MyCustomFont", textAlign: "center"},
    
    searchAssets: {
        alignSelf: "center",
        backgroundColor: "rgba(255, 255, 255, 0.10)",
        width: "80%",
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderRadius: 25,
        marginTop: 5,
        marginBottom: 5,
        borderWidth: 1.5, 
        borderColor: "rgba(255, 255, 255, 0.15)",
        shadowColor: "rgba(78, 205, 197, 0)",
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 15,
        elevation: 2,
    },

    searchAssetsPlaceholder: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        color: "#8b8f9c",
    },

    /* CeFi заблокирован (нет API-ключей бирж): контент заменён заглушкой */
    cefiLockedWrap: {
        flex: 1,
    },

    cefiLocked: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 32,
        gap: 12,
    },

    cefiLockedIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: "rgba(78, 205, 196, 0.12)",
        borderWidth: 1,
        borderColor: "rgba(78, 205, 196, 0.3)",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 4,
    },

    cefiLockedTitle: {
        fontFamily: "MyCustomFont",
        fontSize: 18,
        fontWeight: "600",
        color: "#FFF",
        textAlign: "center",
        letterSpacing: 0.2,
    },

    cefiLockedText: {
        fontFamily: "MyCustomFont",
        fontSize: 13,
        lineHeight: 19,
        color: "#8b8f9c",
        textAlign: "center",
    },

    cefiLockedButton: {
        marginTop: 8,
        backgroundColor: "#4ecdc4",
        paddingVertical: 12,
        paddingHorizontal: 26,
        borderRadius: 999,
    },

    cefiLockedButtonText: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        fontWeight: "600",
        color: "#0a0c10",
        letterSpacing: 0.3,
    },

})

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

const mockPrices: number[] = Array.from({ length: 50 }, () => 
  Number((Math.random() * 999 + 10).toFixed(2))
);

enum InfoGraphikTypeEnum {
    ring = "ring",
    bezier = "bezier",
    bars = "bars",
}

const PREDEFINED_COLORS = [
    "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7",
    "#DDA0DD", "#98D8C8", "#F7B731", "#5D9BEC", "#FF9F4A"
];

function Wallet() {
    const width = useWindowDimensions().width
    const height = useWindowDimensions().height

    const seedPhrase = useHasSeedPhrase()
    const { account, isAccountLoaded, hasExchangeKeys, setAccount } = useWalletAccount()
    const [chapter, setChapter] = useState(0)
    const [isLoading, setIsLoading] = useState(true)
    const [isTapBarVisible, setIsTapBarVisible] = useState(true);
    const lastScrollY = useRef(0);

    const [infoGraphikType, setInfoGraphikType] = useState(InfoGraphikTypeEnum.bezier)
    const [isSearchVisible, setIsSearchVisible] = useState(false)

    /* CeFi без API-ключей бирж — пользоваться CeFi нельзя: показываем модалку,
       а после её закрытия — заглушку вместо контента */
    const isCefiLocked = account === "cefi" && !hasExchangeKeys
    const [isCefiGateDismissed, setIsCefiGateDismissed] = useState(false)

    // Как только CeFi стал заблокирован (первое открытие, удаление ключей) —
    // показываем модалку заново, даже если её закрывали раньше
    useEffect(() => {
        if (isCefiLocked) {
            setIsCefiGateDismissed(false)
        }
    }, [isCefiLocked])

    /* Переключатель счёта: CeFi (биржи) / DeFi (кошелёк).
       DeFi временно отключён — сегмент неактивен и помечен плашкой "Soon",
       открывается только CeFi. Последний открытый счёт запоминается
       и восстанавливается (см. hooks/useWalletAccount).
       Рендерится и в обычном режиме, и в заблокированном (CeFi без ключей). */
    const accountSwitcher = (
        <WalletAccountSwitcher
            account={account ?? "cefi"}
            onChange={setAccount}
        />
    )

    useEffect(() => {
        const backAction = () => {
            linkTo("/")
            return true
        }

        BackHandler.addEventListener(
            "hardwareBackPress",
            backAction,
        )
    }, [])

    useEffect(() => {
        if (seedPhrase !== undefined && isAccountLoaded) {
            setIsLoading(false)
        }
    }, [seedPhrase, isAccountLoaded])

    const handleBarLongPress = (index: number, label: string, value: number, totalPrice: number) => {
        console.log(`Длительное нажатие на ${label}`);
        console.log(`Индекс: ${index}`);
        console.log(`Количество: ${value}`);
        console.log(`Общая стоимость: ${totalPrice}`);
    };

    const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const currentOffsetY = event.nativeEvent.contentOffset.y;
        const isDown = currentOffsetY > lastScrollY.current && currentOffsetY > 50;
        
        if (isDown !== !isTapBarVisible) {
            setIsTapBarVisible(!isDown);
        }
        
        lastScrollY.current = currentOffsetY;
    };

    if (isLoading) {
        return (
            <View style={{backgroundColor: "#0a0c10", flex: 1, justifyContent: "center", alignItems: "center"}}>
                <Text style={{color: "#FFF", fontFamily: "MyCustomFont", fontSize: 20}}>Loading...</Text>
            </View>
        )
    }

    return(
        <View style={{backgroundColor: "#0a0c10", flex: 1}}>
            <Header />

            {/* Оверлей «CREATE WALLET» (создание DeFi-кошелька) скрыт:
                DeFi временно отключён, CeFi доступен и без сид-фразы. */}

            {isCefiLocked ? (
                /* CeFi без API-ключей бирж — контент недоступен,
                   вместо него заглушка с переходом в настройки */
                <View style={style.cefiLockedWrap}>
                    {accountSwitcher}
                    <View style={style.cefiLocked}>
                        <View style={style.cefiLockedIcon}>
                            <Ionicons name="key-outline" size={26} color="#4ecdc4" />
                        </View>
                        <Text style={style.cefiLockedTitle}>Connect an exchange</Text>
                        <Text style={style.cefiLockedText}>
                            CeFi is unavailable without API keys. Add keys for an exchange
                            account (OKX / ByBit) to see your balances, history and positions.
                        </Text>
                        <TouchableOpacity
                            style={style.cefiLockedButton}
                            activeOpacity={0.7}
                            onPress={() => setIsCefiGateDismissed(false)}
                        >
                            <Text style={style.cefiLockedButtonText}>Connect exchange</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            ) : (
            <ScrollView 
                style={{flex: 1}}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                showsVerticalScrollIndicator={false}
            >
                <View style={{paddingBottom: 15}}>
                    {accountSwitcher}
                    {/* Поиск актива: по нажатию открывает модалку с поиском */}
                    <TouchableOpacity
                        style={style.searchAssets}
                        activeOpacity={0.7}
                        onPress={() => setIsSearchVisible(true)}
                    >
                        <Text style={style.searchAssetsPlaceholder}>search assets</Text>
                    </TouchableOpacity>
                    <View style={style.InfoGraphikTypeBar}>
                        <TouchableOpacity onPress={() => setInfoGraphikType(InfoGraphikTypeEnum.bezier)}>
                            <View style={ infoGraphikType === InfoGraphikTypeEnum.bezier ? style.infoGraphikTypeCardSelected : style.infoGraphikTypeCard }>
                                <Image style={style.donat} source={{uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQOZCJTDcEduc2vr-fJnoVEEwrykDxuibXdrQ&s"}} />
                            </View>
                            <Text style={style.indexText}>index</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setInfoGraphikType(InfoGraphikTypeEnum.ring)}>
                            <View style={infoGraphikType === InfoGraphikTypeEnum.ring ? style.infoGraphikTypeCardSelected : style.infoGraphikTypeCard }>
                                <Image style={style.donat} source={{uri: "https://i.etsystatic.com/21185388/r/il/d2cf47/2345419617/il_570xN.2345419617_cscj.jpg"}} />
                            </View>
                            <Text style={style.indexText}>donut</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setInfoGraphikType(InfoGraphikTypeEnum.bars)}>
                            <View style={ infoGraphikType === InfoGraphikTypeEnum.bars ? style.infoGraphikTypeCardSelected : style.infoGraphikTypeCard }>
                                <Image style={style.donat} source={{uri: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTtCSR8S__oFUf4LGsqYOrE4YL2SzvinWMLnQ&s"}} />
                            </View>
                            <Text style={style.indexText}>Bars</Text>
                        </TouchableOpacity>
                    </View>
                    <GestureHandlerRootView style={{flex: 1}}>
                        {
                            infoGraphikType === InfoGraphikTypeEnum.bezier ? (
                                <View>
                                    <Text style={style.text}>{`$${String(mockPrices.at(-1)).replace(".", ",")}`}</Text>
                                    <BezierCurve 
                                        priceArray={mockPrices}
                                        width={width} 
                                        height={height/4.2}
                                        background="#0a0c10" />
                                </View>
                            ) : ( infoGraphikType === InfoGraphikTypeEnum.ring ? (
                                <View style={{margin: "auto"}}>
                                    <RingDiagram 
                                        data={assets} 
                                        diameter={width/1.5}
                                        height={height/3}
                                        colors={PREDEFINED_COLORS}
                                        backgroundColor="#0a0c10" />
                                </View>
                            ) : (
                                <View style={{margin: "auto", flex: 1}}>
                                    <Histograms
                                      columns={['btc', 'eth', 'sol', 'car', 'pol', 'ril', 'doge', 'light']}
                                      values={[0.001, 4.2, 25.0, 100.0, 500.0, 1000.0, 5000.0, 10000.0]}
                                      prices={[6000000000, 250000, 15000, 50, 8, 0.5, 0.1, 0.05]}
                                      canvasWidth={width}
                                      canvasHeight={height/3}
                                      onBarLongPress={handleBarLongPress}
                                    />
                                </View>
                            ))
                        }
                    </GestureHandlerRootView>
                    
                    {chapter === 0 ? <YourAssets assets={assets}/> : chapter === 1 ? <HistoryView /> : chapter === 2 ? <Trade/> : <RecomendedAssets/>}
                </View>
            </ScrollView>
            )}

            {/* Нижняя панель скрыта, пока CeFi заблокирован (нет API-ключей) */}
            <TapBarInInvestingBagPage 
                setState={setChapter} 
                isVisible={isTapBarVisible && !isCefiLocked} 
            />

            <SearchAssetsModal
                visible={isSearchVisible}
                onClose={() => setIsSearchVisible(false)}
            />

            {/* Блокировка CeFi без API-ключей: модалка вместо баннера-предупреждения */}
            <ConnectExchangeModal
                visible={isCefiLocked && !isCefiGateDismissed}
                onClose={() => setIsCefiGateDismissed(true)}
                onOpenSettings={() => {
                    setIsCefiGateDismissed(true)
                    linkTo("/settings")
                }}
            />
        </View>
    )
}

export default Wallet;
