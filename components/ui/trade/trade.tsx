import { useState } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { GetCrypto } from "../modals/getCrypto";
import { SendCrypto } from "../modals/sendCrypto";
import { SwapCrypto } from "../modals/swapCrypto";

export function Trade() {
    const [swapVisible, setSwapVisible] = useState<boolean>(false)
    const [sendVisible, setSendVisible] = useState<boolean>(false)
    const [getVisible, setGetVisible] = useState<boolean>(false)

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Quick actions</Text>
            <View style={styles.operationBlock}>
                <TouchableOpacity 
                    style={styles.operationContainer}
                    activeOpacity={0.5}
                    onPress={() => {
                        console.log("Swap button pressed");
                        setSwapVisible(true);
                    }}
                >
                    <View style={styles.iconWrapper}>
                        <Image style={styles.operationImage} source={{uri: "https://cdn-icons-png.flaticon.com/512/7969/7969722.png"}} />
                    </View>
                    <Text style={styles.operationText}>Swap</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={styles.operationContainer} 
                    activeOpacity={0.5}
                    onPress={() => setSendVisible(sendVisible === false ? true : false)}    
                >
                    <View style={styles.iconWrapper}>
                        <Image style={styles.operationImage} source={{uri: "https://cdn-icons-png.flaticon.com/512/5404/5404677.png"}} />
                    </View>
                    <Text style={styles.operationText}>Send</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={styles.operationContainer} 
                    activeOpacity={0.5}
                    onPress={() => setGetVisible(getVisible === false ? true : false)}
                >
                    <View style={styles.iconWrapper}>
                        <Image style={styles.operationImage} source={{uri: "https://cdn-icons-png.freepik.com/512/6294/6294250.png"}} />
                    </View>
                    <Text style={styles.operationText}>Get</Text>
                </TouchableOpacity>
            </View>
            
            <SwapCrypto modalVisible={swapVisible} setModalVisible={setSwapVisible}/>
            <SendCrypto modalVisible={sendVisible} setModalVisible={setSendVisible}/>
            <GetCrypto modalVisible={getVisible} setModalVisible={setGetVisible}/>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1, // Добавим flex: 1
        backgroundColor: '#0a0c10',
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 8,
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

    operationBlock: {
        flexDirection: "row",
        justifyContent: "space-around",
        alignItems: "center",
        gap: 12,
    },

    operationContainer: {
        flex: 1,
        alignItems: "center",
        gap: 8,
    },

    iconWrapper: {
        width: 70,
        height: 70,
        borderRadius: 16,
        backgroundColor: '#14181f',
        justifyContent: "center",
        alignItems: "center",
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
    },

    operationImage: {
        width: 40,
        height: 40,
        resizeMode: 'contain',
    },

    operationText: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: "#8b8f9c",
        textAlign: "center",
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },
});
