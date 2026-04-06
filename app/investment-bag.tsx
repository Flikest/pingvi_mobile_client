import { BezierCurve } from "@/components/ui/charts/bezierCurve";
import { RingDiagram } from "@/components/ui/charts/ringDiagram";
import { Header } from "@/components/ui/header/header";
import { HistoryView } from "@/components/ui/history/history";
import { YourAssets } from "@/components/ui/yourAssets/yourAssets";
import { YourAsset } from "@/dto/dto";
import React, { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";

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
    }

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

const mockPrices: number[] = Array.from({ length: 100 }, () => 
  Number((Math.random() * 990 + 10).toFixed(2))
);

enum InfoGraphikTypeEnum {
    ring = "ring",
    bezier = "bezier",
}

const PREDEFINED_COLORS = [
    "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7",
    "#DDA0DD", "#98D8C8", "#F7B731", "#5D9BEC", "#FF9F4A"
];

function InvestmentBag() {
    const width = useWindowDimensions().width
    const height = useWindowDimensions().height

    const sectorColors: string[] = randomColors(assets.length)

    const [infoGraphikType, setInfoGraphikType] = useState(InfoGraphikTypeEnum.bezier)

    return(
        <ScrollView style={{backgroundColor: "#0a0c10"}}>
            <Header />

            <ScrollView style={style.history}>
                <View>
                    <View style={style.InfoGraphikTypeBar}>
                        <TouchableOpacity onPress={() => setInfoGraphikType(InfoGraphikTypeEnum.bezier)}>
                            <View style={ infoGraphikType === InfoGraphikTypeEnum.bezier ? style.infoGraphikTypeCardSelected : style.infoGraphikTypeCard }>
                                <Text style={style.sigma}>{'\u2211'}</Text>
                            </View>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setInfoGraphikType(InfoGraphikTypeEnum.ring)}>
                            <View style={infoGraphikType === InfoGraphikTypeEnum.ring ? style.infoGraphikTypeCardSelected : style.infoGraphikTypeCard }>
                                <Image style={style.donat} src="https://www.cat-in-web.ru/wp-content/uploads/image-9.png" />
                            </View>
                        </TouchableOpacity>
                    </View>

                        {
                            infoGraphikType === InfoGraphikTypeEnum.bezier ? (
                                <View>
                                    <Text style={style.text}>{`$${String(mockPrices.at(-1)).replace(".", ",")}`}</Text>
                                    <BezierCurve 
                                        priceArray={mockPrices}
                                        width={width} 
                                        height={height/3}
                                        background="#0a0c10" />
                                </View>
                             ) : (
                                <View style={{margin: "auto"}}>
                                    <RingDiagram 
                                        data={assets} 
                                        diameter={width/1.5}
                                        height={height/3}
                                        colors={PREDEFINED_COLORS}
                                        backgroundColor="#0a0c10" />
                                </View>
                            )
                        }

                </View>
                <YourAssets assets={assets}/>
                <HistoryView />
            </ScrollView>
        </ScrollView>
    )
}

function randomColors (n: number): string[] {
    const result: string[] = [];
    for (let i = 0; i < n; i++) {
        const randomColor = Math.floor(Math.random() * 16777215).toString(16);
        result.push(randomColor);
    };

    return result;
} 

export default InvestmentBag;
