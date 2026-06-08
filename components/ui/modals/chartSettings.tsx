import { Cross } from "@/assets/svg/cross";
import { useVisitbeChartSettingsModal } from "@/store/useVisibleChartSettingsModal";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },

    modalView: {
        width: '90%',
        backgroundColor: '#14181f', 
        padding: 20, 
        borderRadius: 10, 
        elevation: 5
    },

    textH1: {
        fontSize: 20,
        fontFamily: "MyCustomFont",
        color: "#fff",
    },

    textH2: {
        fontSize: 15,
        fontFamily: "MyCustomFont",
        color: "#fff",
        marginBottom: 15,
    },

    textP: {
        fontSize: 12,
        fontFamily: "MyCustomFont",
        color: "#fff",
    },

    input: {
        borderColor: '#ccc',
        borderWidth: 1,
        borderRadius: 5,
        padding: 5,
        marginTop: 5,
        color: '#fff',
    },
    
    modalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        borderBottomWidth: 1,
        borderBottomColor: "#FFF",
        paddingBottom: 15,
        marginBottom: 20,
    },

    contentContainer: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 20,
    },

    settingsContainer: {
        flex: 1,
    },

    previewContainer: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
    },

    colorSettingRow: {
        marginBottom: 15,
    },

    colorInfo: {
        gap: 5,
    },

    colorPreview: {
        width: 20,
        height: 20,
        borderRadius: 3,
        marginVertical: 5,
    },

    canvasWrapper: {
        width: 100,
        height: 100,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#262a31',
        borderRadius: 8,
        marginTop: 10,
    },

    canvas: {
        flex: 1,
        width: 200,
        height: 150,
    }
})



export function ModalChartSettings() {
    const VisitbeChartSettingsModal = useVisitbeChartSettingsModal()
    const modalVisible = VisitbeChartSettingsModal.modalVisible;
    const setModalVisible = VisitbeChartSettingsModal.setModalVisible;
    
    const [bullColorText, setBullColorText] = useState<string>("#26b421")
    const [isBullColorEditing, setIsBullColorEditing] = useState<boolean>(false)
    const [bearColorText, setBearColorText] = useState<string>("#c0321f")
    const [isBearColorEditing, setIsBearColorEditing] = useState<boolean>(false)

    return (
        <Modal 
            animationType="slide"
            transparent={true}
            visible={modalVisible}
            onRequestClose={() => setModalVisible(false)}
        >
            <View style={styles.modalContainer}>
                <View style={styles.modalView}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.textH1}>Chart settings</Text>
                        <Pressable onPress={() => setModalVisible(false)}>
                            <Cross/>
                        </Pressable>
                    </View>

                    <View style={styles.contentContainer}>
                        <View style={styles.settingsContainer}>
                            <Text style={styles.textH2}>Candle color</Text>
                    
                            <View style={styles.colorSettingRow}>
                                <View style={styles.colorInfo}>
                                    <Text style={styles.textP}>bull color</Text>
                                    <View style={[styles.colorPreview, { backgroundColor: bullColorText }]} />
                                    {isBullColorEditing ? (
                                        <TextInput
                                            style={[styles.textP, styles.input]}
                                            value={bullColorText}
                                            onChangeText={setBullColorText}
                                            onBlur={() => setIsBullColorEditing(false)}
                                            autoFocus={true}
                                        />
                                    ) : (
                                        <Pressable onPress={() => setIsBullColorEditing(true)}>
                                            <Text style={styles.textP}>{bullColorText}</Text>
                                        </Pressable>
                                    )}
                                </View>
                            </View>

                            <View style={styles.colorSettingRow}>
                                <View style={styles.colorInfo}>
                                    <Text style={styles.textP}>bear color</Text>
                                    <View style={[styles.colorPreview, { backgroundColor: bearColorText }]} />
                                    {isBearColorEditing ? (
                                        <TextInput
                                            style={[styles.textP, styles.input]}
                                            value={bearColorText}
                                            onChangeText={setBearColorText}
                                            onBlur={() => setIsBearColorEditing(false)}
                                            autoFocus={true}
                                        />
                                    ) : (
                                        <Pressable onPress={() => setIsBearColorEditing(true)}>
                                            <Text style={styles.textP}>{bearColorText}</Text>
                                        </Pressable>
                                    )}
                                </View>
                            </View>
                        </View>

                        <View style={styles.previewContainer}>
                            <Text style={styles.textP}>Preview</Text>
                            <View style={styles.canvasWrapper}>
                                <CandlePreview bullColor={bullColorText} bearColor={bearColorText} />
                            </View>
                        </View>
                    </View>
                </View>
            </View>
        </Modal>
    )
}


function CandlePreview({ bullColor, bearColor }: { bullColor: string, bearColor: string }) {
    return (
        <View style={previewStyles.container}>
            <View style={previewStyles.candleWrapper}>
                <View style={[previewStyles.shadow, { backgroundColor: bullColor, height: 40 }]} />
                <View style={[previewStyles.body, { backgroundColor: bullColor, height: 25 }]} />
            </View>
            
            <View style={previewStyles.candleWrapper}>
                <View style={[previewStyles.shadow, { backgroundColor: bearColor, height: 45 }]} />
                <View style={[previewStyles.body, { backgroundColor: bearColor, height: 20 }]} />
            </View>
        </View>
    );
}

const previewStyles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'flex-end',
        gap: 20,
        paddingVertical: 20,
    },

    candleWrapper: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center"
    },
    shadow: {
        width: 2,
    },
    body: {
        width: 25,
        marginTop: -2,
    },
});
