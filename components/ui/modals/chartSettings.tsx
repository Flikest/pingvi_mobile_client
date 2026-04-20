import { Cross } from "@/assets/svg/cross";
import { useVisitbeChartSettingsModal } from "@/store/useVisibleChartSettingsModal";
import { Canvas } from "@shopify/react-native-skia";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Candles } from "../charts/candles";


const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },

    modalView: {
        margin: 20, 
        backgroundColor: '#14181f', 
        padding: 35, 
        borderRadius: 10, 
        alignItems: 'center', 
        elevation: 5
    },

    text: {
        fontSize: 15,
        fontFamily: "MyCustomFont",
        padding: 10,
        borderWidth: 1,
        borderColor: 'transparent',
        color: "#fff"
    },
    input: {
      borderColor: '#ccc',
      borderRadius: 5,
    },

    candleColorSettings: {
        display: "flex",
        flexDirection: "row"
    },
})



export function ModalChartSettings() {
    // сделать запрос в asyncStorage 
    try {

    } catch(err) {
        console.error(err)
    }

    const VisitbeChartSettingsModal = useVisitbeChartSettingsModal()

    const modalVisible = VisitbeChartSettingsModal.modalVisible;
    const setModalVisible = VisitbeChartSettingsModal.setModalVisible;
    
    const [bullColorText, setBullColorText] = useState<string>("#26b421")
    const [isBullColorEditing, setIsBullColorEditing] = useState<boolean>(false)

    const [bearColorText, setBearColorText] = useState<string>("#c0321f")
    const [isBearColorEditing, setIsBearColorEditing] = useState<boolean>(false)


    return (
        <View>
            <Modal 
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalView}>
                    <Pressable onPress={() => setModalVisible(false)}>
                        <Cross/>
                    </Pressable>
                    <Text style={styles.text}>CHART SETTINGS</Text>
                    <View>
                        <Text style={styles.text}>candle color</Text>
                        <View style={styles.candleColorSettings}>
                            <View>
                                <Text style={styles.text}>bull color</Text>
                                <View style={{width: 15, height: 15, borderRadius: 3, backgroundColor: bullColorText}}></View>
                                {isBullColorEditing ? (
                                    <TextInput
                                        style={[styles.text, styles.input]}
                                        value={bullColorText}
                                        onChangeText={setBullColorText}
                                        onBlur={() => setIsBullColorEditing(false)}
                                        autoFocus={true}
                                    />
                                ) : (
                                    <Pressable onPress={() => setIsBullColorEditing(true)}>
                                        <Text style={styles.text}>{bullColorText}</Text>
                                    </Pressable>
                                )}
                            </View>
                            <Text style={styles.text}>bear color</Text>
                            <View style={{width: 15, height: 15, borderRadius: 3, backgroundColor: bearColorText}}></View>
                                {isBearColorEditing ? (
                                <TextInput
                                style={[styles.text, styles.input]}
                                value={bearColorText}
                                onChangeText={setBearColorText}
                                onBlur={() => setIsBearColorEditing(false)}
                                autoFocus={true}
                                />
                                ) : (
                                <Pressable onPress={() => setIsBearColorEditing(true)}>
                                    <Text style={styles.text}>{bearColorText}</Text>
                                </Pressable>
                                )}
                        </View>
                        <View style={{flex: 1, width: 33, height: 33}}>
                            <Canvas style={{width: 33, height: 40, backgroundColor: "#14181f"}}>
                                <Candles data={
                                    [
                                        {open: 30, high: 0, low: 40, close: 10, time: 1},
                                        {open: 10, high: 0, low: 40, close: 30, time: 1},
                                    ]
                                    }
                                    spacingBetweenCandles={3} 
                                    candleWidth={15} 
                                    canvasHeight={40} 
                                    canvasWidth={33} 
                                    colorBullishCandle={bullColorText} 
                                    colorBearishCandle={bearColorText}
                                />
                                </Canvas>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    )
}
