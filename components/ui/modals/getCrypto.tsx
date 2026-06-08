import { useState } from "react";
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import QRCode from 'react-native-qrcode-svg'; // Вам нужно будет установить: npm install react-native-qrcode-svg

export function GetCrypto(props: {modalVisible: boolean, setModalVisible: (visible: boolean) => void}) {
    const [selectedCurrency, setSelectedCurrency] = useState<string>("ETH")
    const [selectedNetwork, setSelectedNetwork] = useState<string>("ERC-20")
    const [copyAddress, setCopyAddress] = useState<string>("0x1234...5678")

    const copyToClipboard = () => {
        // Здесь логика копирования адреса
        console.log("Address copied:", copyAddress)
    }

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={props.modalVisible}
            onRequestClose={() => props.setModalVisible(false)} 
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    <ScrollView 
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.scrollContent}
                    >
                        <View style={styles.header}>
                            <TouchableOpacity 
                                onPress={() => props.setModalVisible(false)}
                                style={styles.backButton}
                            >
                                <Image source={require("@/assets/images/back.png")} style={styles.backIcon} />
                            </TouchableOpacity>
                            <Text style={styles.headerTitle}>Receive</Text>
                            <View style={styles.placeholder} />
                        </View>

                        <View style={styles.getBoard}>
                            <View style={styles.currencyCard}>
                                <Text style={styles.getLabel}>Select currency</Text>
                                <TouchableOpacity style={styles.currencySelector}>
                                    <View style={styles.currencySelectorLeft}>
                                        <View style={styles.currencyIconPlaceholder}>
                                            <Text style={styles.currencyIconText}>
                                                {selectedCurrency === "ETH" ? "⟠" : "₿"}
                                            </Text>
                                        </View>
                                        <View>
                                            <Text style={styles.currencySymbol}>{selectedCurrency}</Text>
                                            <Text style={styles.currencyName}>
                                                {selectedCurrency === "ETH" ? "Ethereum" : "Bitcoin"}
                                            </Text>
                                        </View>
                                    </View>
                                    <Text style={styles.dropdownSymbol}>▼</Text>
                                </TouchableOpacity>
                            </View>

                            <View style={styles.networkCard}>
                                <Text style={styles.getLabel}>Select network</Text>
                                <TouchableOpacity style={styles.networkSelector}>
                                    <Text style={styles.networkName}>{selectedNetwork}</Text>
                                    <Text style={styles.dropdownSymbol}>▼</Text>
                                </TouchableOpacity>
                            </View>

                            <View style={styles.qrCard}>
                                <Text style={styles.getLabel}>QR code</Text>
                                <View style={styles.qrContainer}>
                                    <View style={styles.qrPlaceholder}>
                                        <QRCode 
                                            value={copyAddress}
                                            size={200}
                                            backgroundColor="#14181f"
                                            color="#4ecdc4"
                                        />
                                    </View>
                                </View>
                            </View>

                            <View style={styles.addressCard}>
                                <Text style={styles.getLabel}>Your address</Text>
                                <View style={styles.addressContainer}>
                                    <Text style={styles.addressText}>{copyAddress}</Text>
                                    <TouchableOpacity 
                                        style={styles.copyButton}
                                        onPress={copyToClipboard}
                                    >
                                        <Text style={styles.copyButtonText}>Copy</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={styles.infoCard}>
                                <Text style={styles.infoTitle}>Important information</Text>
                                <Text style={styles.infoText}>
                                    • Only send {selectedCurrency} to this address
                                </Text>
                                <Text style={styles.infoText}>
                                    • Minimum deposit: 0.01 {selectedCurrency}
                                </Text>
                                <Text style={styles.infoText}>
                                    • Deposit time: ~5-30 minutes
                                </Text>
                                <Text style={styles.infoText}>
                                    • Network fee: paid by sender
                                </Text>
                            </View>
                        </View>

                        <View style={styles.supportedSection}>
                            <Text style={styles.sectionTitle}>Supported assets</Text>
                            <View style={styles.supportedAssets}>
                                <View style={styles.supportedAsset}>
                                    <View style={styles.supportedAssetIcon}>
                                        <Text style={styles.supportedAssetIconText}>⟠</Text>
                                    </View>
                                    <Text style={styles.supportedAssetName}>ETH</Text>
                                    <Text style={styles.supportedAssetNetwork}>ERC-20</Text>
                                </View>
                                <View style={styles.supportedAsset}>
                                    <View style={styles.supportedAssetIcon}>
                                        <Text style={styles.supportedAssetIconText}>₿</Text>
                                    </View>
                                    <Text style={styles.supportedAssetName}>BTC</Text>
                                    <Text style={styles.supportedAssetNetwork}>Bitcoin</Text>
                                </View>
                                <View style={styles.supportedAsset}>
                                    <View style={styles.supportedAssetIcon}>
                                        <Text style={styles.supportedAssetIconText}>●</Text>
                                    </View>
                                    <Text style={styles.supportedAssetName}>USDC</Text>
                                    <Text style={styles.supportedAssetNetwork}>ERC-20</Text>
                                </View>
                            </View>
                        </View>
                    </ScrollView>

                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.shareButton}>
                            <Text style={styles.shareButtonText}>Share address</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: '#0a0c10',
    },
    modalContent: {
        flex: 1,
        backgroundColor: '#0a0c10',
    },
    scrollContent: {
        paddingBottom: 100,
    },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#1c1f26',
    },
    backButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    backIcon: {
        width: 24,
        height: 24,
        tintColor: '#8b8f9c',
    },
    headerTitle: {
        fontFamily: "MyCustomFont",
        fontSize: 20,
        color: "#FFFFFF",
        textTransform: "uppercase",
        letterSpacing: 1,
    },
    placeholder: {
        width: 40,
    },
    getBoard: {
        padding: 20,
    },
    currencyCard: {
        backgroundColor: '#14181f',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#1c1f26',
    },
    getLabel: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#8b8f9c',
        marginBottom: 12,
        textTransform: "uppercase",
    },
    currencySelector: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#1c1f26',
        padding: 12,
        borderRadius: 12,
    },
    currencySelectorLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    currencyIconPlaceholder: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#4ecdc4',
        justifyContent: 'center',
        alignItems: 'center',
    },
    currencyIconText: {
        fontSize: 20,
        color: '#0a0c10',
        fontFamily: "MyCustomFont",
    },
    currencySymbol: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        color: '#FFFFFF',
        fontWeight: '600',
    },
    currencyName: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#8b8f9c',
    },
    networkCard: {
        backgroundColor: '#14181f',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#1c1f26',
    },
    networkSelector: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#1c1f26',
        padding: 12,
        borderRadius: 12,
        marginBottom: 12,
    },
    networkName: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        color: '#FFFFFF',
    },
    networkWarning: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#e74c3c',
        marginTop: 8,
    },
    qrCard: {
        backgroundColor: '#14181f',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#1c1f26',
        alignItems: 'center',
    },
    qrContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    qrPlaceholder: {
        padding: 16,
        backgroundColor: '#14181f',
        borderRadius: 16,
    },
    addressCard: {
        backgroundColor: '#14181f',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#1c1f26',
    },
    addressContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#1c1f26',
        padding: 12,
        borderRadius: 12,
        gap: 12,
    },
    addressText: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        color: '#FFFFFF',
        flex: 1,
    },
    copyButton: {
        backgroundColor: '#4ecdc4',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
    },
    copyButtonText: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#0a0c10',
        fontWeight: '600',
    },
    infoCard: {
        backgroundColor: '#1c1f26',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#4ecdc4',
        borderStyle: 'dashed',
    },
    infoTitle: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        color: '#4ecdc4',
        marginBottom: 12,
        fontWeight: '600',
    },
    infoText: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#8b8f9c',
        marginBottom: 8,
        lineHeight: 18,
    },
    supportedSection: {
        paddingHorizontal: 20,
        paddingBottom: 20,
    },
    sectionTitle: {
        fontFamily: "MyCustomFont",
        fontSize: 18,
        color: "#FFFFFF",
        marginBottom: 16,
        textTransform: "uppercase",
    },
    supportedAssets: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    supportedAsset: {
        flex: 1,
        backgroundColor: '#14181f',
        borderRadius: 12,
        padding: 12,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#1c1f26',
    },
    supportedAssetIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#1c1f26',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 8,
    },
    supportedAssetIconText: {
        fontSize: 24,
        color: '#4ecdc4',
    },
    supportedAssetName: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        color: '#FFFFFF',
        fontWeight: '600',
        marginBottom: 4,
    },
    supportedAssetNetwork: {
        fontFamily: "MyCustomFont",
        fontSize: 10,
        color: '#8b8f9c',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#0a0c10',
        paddingHorizontal: 20,
        paddingVertical: 16,
        borderTopWidth: 1,
        borderTopColor: '#1c1f26',
    },
    shareButton: {
        backgroundColor: '#4ecdc4',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
    },
    shareButtonText: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        color: '#0a0c10',
        textTransform: "uppercase",
        fontWeight: '600',
    },
    dropdownSymbol: {
        color: '#8b8f9c',
        fontSize: 12,
        fontFamily: "MyCustomFont",
    },
})
