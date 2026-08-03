import { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Cross } from "../../../assets/svg/cross";
import { ColorPickerState } from "../../../dto/settings";
import { useSettings } from "../../../hooks/useSettings";
import { useVisitbeChartSettingsModal } from "../../../store/useVisibleChartSettingsModal";
import { ColorPicker } from "../settings/ColorPicker";

const styles = StyleSheet.create({
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.7)',
    },

    modalView: {
        width: '90%',
        maxWidth: 400,
        backgroundColor: '#07070a',
        padding: 24,
        borderRadius: 16,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },

    textH1: {
        fontSize: 22,
        fontFamily: "MyCustomFont",
        color: "#ffffff",
        letterSpacing: 0.3,
        fontWeight: '600',
    },

    textH2: {
        fontSize: 16,
        fontFamily: "MyCustomFont",
        color: "#e8e8e8",
        marginBottom: 18,
        letterSpacing: 0.2,
        fontWeight: '500',
    },

    textP: {
        fontSize: 13,
        fontFamily: "MyCustomFont",
        color: "#b0b8c4",
        letterSpacing: 0.2,
    },

    modalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.08)',
        paddingBottom: 16,
        marginBottom: 24,
    },

    contentContainer: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 24,
    },

    settingsContainer: {
        flex: 1,
    },

    previewContainer: {
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: 100,
    },

    colorSettingRow: {
        marginBottom: 18,
        padding: 12,
        backgroundColor: 'rgba(255,255,255,0.03)',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.05)',
    },

    colorInfo: {
        gap: 6,
    },

    colorPreviewWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginVertical: 6,
    },

    colorPreview: {
        width: 32,
        height: 32,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.1)',
    },

    canvasWrapper: {
        width: 110,
        height: 110,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },

    colorButton: {
        backgroundColor: 'rgba(255,255,255,0.08)',
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 8,
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },

    colorButtonText: {
        color: '#d0d8e4',
        fontSize: 12,
        fontFamily: "MyCustomFont",
        letterSpacing: 0.3,
        fontWeight: '500',
    },

    colorLabel: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },

    colorDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },

    colorHexText: {
        fontSize: 11,
        fontFamily: "MyCustomFont",
        color: '#6a7280',
        letterSpacing: 0.5,
        paddingHorizontal: 8,
        paddingVertical: 4,
        backgroundColor: 'rgba(0,0,0,0.3)',
        borderRadius: 4,
    },

    colorName: {
        fontSize: 13,
        fontFamily: "MyCustomFont",
        color: '#e8e8e8',
        fontWeight: '500',
    },

    previewLabel: {
        fontSize: 11,
        fontFamily: "MyCustomFont",
        color: '#6a7280',
        letterSpacing: 0.5,
        marginBottom: 8,
        textTransform: 'uppercase',
    },

    candleContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'center',
        gap: 16,
        height: 70,
    },

    candleItem: {
        alignItems: 'center',
        gap: 4,
    },

    candleShadow: {
        width: 3,
        borderRadius: 2,
    },

    candleBody: {
        width: 28,
        borderRadius: 4,
        minHeight: 10,
    },

    candleLabel: {
        fontSize: 9,
        fontFamily: "MyCustomFont",
        color: '#6a7280',
        textTransform: 'uppercase',
        letterSpacing: 0.3,
    },

    modalPressable: {
        flex: 1,
        width: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
});

const colorPalette = [
    '#00B894',
    '#2e86de',
    '#26DE81',
    '#6c5ce7',
    '#ffffff',
    '#9b59b6',
    '#f1c40f',
    '#EB3B5A',
];

export function ModalChartSettings() {
    const VisitbeChartSettingsModal = useVisitbeChartSettingsModal();
    const modalVisible = VisitbeChartSettingsModal.modalVisible;
    const setModalVisible = VisitbeChartSettingsModal.setModalVisible;

    const { settings, updateSetting } = useSettings();
    
    const [bullColorText, setBullColorText] = useState<string>(settings.bullishBarColor);
    const [bearColorText, setBearColorText] = useState<string>(settings.bearishBarColor);    

    const [showColorPicker, setShowColorPicker] = useState<boolean>(false);
    const [editingColorType, setEditingColorType] = useState<'bull' | 'bear'>('bull');

    // Синхронизация локальных состояний с settings при открытии модалки
    useEffect(() => {
        if (modalVisible) {
            setBullColorText(settings.bullishBarColor);
            setBearColorText(settings.bearishBarColor);
        }
    }, [modalVisible, settings.bullishBarColor, settings.bearishBarColor]);

    const handleOpenColorPicker = (type: 'bull' | 'bear') => {
        setEditingColorType(type);
        setShowColorPicker(true);
    };

    const handleColorSelect = (color: string) => {
        if (editingColorType === 'bull') {
            setBullColorText(color);
            // Сохраняем в MMKV через updateSetting
            updateSetting('bullishBarColor', color);
        } else {
            setBearColorText(color);
            // Сохраняем в MMKV через updateSetting
            updateSetting('bearishBarColor', color);
        }
        setShowColorPicker(false);
    };

    const getColorPickerState = (type: 'bull' | 'bear'): ColorPickerState => {
        return {
            type: type === 'bull' ? 'bullish' : 'bearish',
            palette: colorPalette,
        };
    };

    const getColorName = (hexColor: string): string => {
        const colorMap: Record<string, string> = {
            '#00B894': 'Mint',
            '#2e86de': 'Blue',
            '#26DE81': 'Green',
            '#6c5ce7': 'Purple',
            '#ffffff': 'White',
            '#9b59b6': 'Violet',
            '#f1c40f': 'Yellow',
            '#EB3B5A': 'Red',
        };
        return colorMap[hexColor] || hexColor;
    };

    return (
        <Modal 
            animationType="fade"
            transparent={true}
            visible={modalVisible}
            onRequestClose={() => setModalVisible(false)}
        >
            <Pressable 
                style={styles.modalPressable}
                onPress={() => setModalVisible(false)}
            >
                <Pressable 
                    onPress={(e) => e.stopPropagation()}
                    style={styles.modalView}
                >
                    <View style={styles.modalHeader}>
                        <Text style={styles.textH1}>Chart Settings</Text>
                        <Pressable 
                            onPress={() => setModalVisible(false)}
                            style={({ pressed }) => ({
                                opacity: pressed ? 0.6 : 1,
                                padding: 4,
                            })}
                        >
                            <Cross />
                        </Pressable>
                    </View>

                    <View style={styles.contentContainer}>
                        <View style={styles.settingsContainer}>
                            <Text style={styles.textH2}>Candle Colors</Text>
                    
                            <View style={styles.colorSettingRow}>
                                <View style={styles.colorInfo}>
                                    <View style={styles.colorLabel}>
                                        <View style={[styles.colorDot, {backgroundColor: bullColorText}]} />
                                        <Text style={styles.colorName}>Bullish</Text>
                                    </View>
                                    <View style={styles.colorPreviewWrapper}>
                                        <View style={[styles.colorPreview, { backgroundColor: bullColorText }]} />
                                        <View>
                                            <Text style={styles.colorButtonText}>
                                                {getColorName(bullColorText)}
                                            </Text>
                                            <Text style={styles.colorHexText}>
                                                {bullColorText}
                                            </Text>
                                        </View>
                                    </View>
                                    <Pressable 
                                        onPress={() => handleOpenColorPicker('bull')}
                                        style={({ pressed }) => [
                                            styles.colorButton,
                                            { opacity: pressed ? 0.7 : 1 }
                                        ]}
                                    >
                                        <Text style={styles.colorButtonText}>Change Color</Text>
                                    </Pressable>
                                </View>
                            </View>

                            <View style={styles.colorSettingRow}>
                                <View style={styles.colorInfo}>
                                    <View style={styles.colorLabel}>
                                        <View style={[styles.colorDot, {backgroundColor: bearColorText}]} />
                                        <Text style={styles.colorName}>Bearish</Text>
                                    </View>
                                    <View style={styles.colorPreviewWrapper}>
                                        <View style={[styles.colorPreview, { backgroundColor: bearColorText }]} />
                                        <View>
                                            <Text style={styles.colorButtonText}>
                                                {getColorName(bearColorText)}
                                            </Text>
                                            <Text style={styles.colorHexText}>
                                                {bearColorText}
                                            </Text>
                                        </View>
                                    </View>
                                    <Pressable 
                                        onPress={() => handleOpenColorPicker('bear')}
                                        style={({ pressed }) => [
                                            styles.colorButton,
                                            { opacity: pressed ? 0.7 : 1 }
                                        ]}
                                    >
                                        <Text style={styles.colorButtonText}>Change Color</Text>
                                    </Pressable>
                                </View>
                            </View>
                        </View>

                        <View style={styles.previewContainer}>
                            <Text style={styles.previewLabel}>Preview</Text>
                            <View style={styles.canvasWrapper}>
                                <CandlePreview bullColor={bullColorText} bearColor={bearColorText} />
                            </View>
                        </View>
                    </View>
                </Pressable>
            </Pressable>

            {showColorPicker && (
                <ColorPicker
                    colorPicker={getColorPickerState(editingColorType)}
                    currentColor={editingColorType === 'bull' ? bullColorText : bearColorText}
                    onSelect={handleColorSelect}
                    onClose={() => setShowColorPicker(false)}
                />
            )}
        </Modal>
    );
}

function CandlePreview({ bullColor, bearColor }: { bullColor: string; bearColor: string }) {
    return (
        <View style={styles.candleContainer}>
            <View style={styles.candleItem}>
                <View style={[styles.candleShadow, { backgroundColor: bullColor, height: 32 }]} />
                <View style={[styles.candleBody, { backgroundColor: bullColor, height: 20 }]} />
                <Text style={styles.candleLabel}>Bull</Text>
            </View>
            
            <View style={styles.candleItem}>
                <View style={[styles.candleShadow, { backgroundColor: bearColor, height: 42 }]} />
                <View style={[styles.candleBody, { backgroundColor: bearColor, height: 16 }]} />
                <Text style={styles.candleLabel}>Bear</Text>
            </View>
        </View>
    );
}
