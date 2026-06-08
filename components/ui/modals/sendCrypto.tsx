import { useState } from "react"
import { Image, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native"

export function SendCrypto(props: {modalVisible: boolean, setModalVisible: (visible: boolean) => void}) {
    const [amount, setAmount] = useState<string>("")
    const [address, setAddress] = useState<string>("")
    const [selectedCurrency, setSelectedCurrency] = useState<string>("ETH")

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
                            <Text style={styles.headerTitle}>Send</Text>
                            <View style={styles.placeholder} />
                        </View>

                        <View style={styles.sendBoard}>
                            <View style={styles.sendCard}>
                                <Text style={styles.sendLabel}>Asset</Text>
                                <TouchableOpacity style={styles.assetSelector}>
                                    <View style={styles.assetSelectorLeft}>
                                        <View style={styles.assetIconPlaceholder}>
                                            <Text style={styles.assetIconText}>₿</Text>
                                        </View>
                                        <View>
                                            <Text style={styles.assetSymbol}>{selectedCurrency}</Text>
                                            <Text style={styles.assetName}>
                                                {selectedCurrency === "ETH" ? "Ethereum" : "Bitcoin"}
                                            </Text>
                                        </View>
                                    </View>
                                    <Text style={styles.dropdownSymbol}>▼</Text>
                                </TouchableOpacity>
                                
                                <View style={styles.balanceInfo}>
                                    <Text style={styles.balanceLabel}>Available balance</Text>
                                    <Text style={styles.balanceValue}>2.45 {selectedCurrency}</Text>
                                </View>
                            </View>

                            <View style={styles.sendCard}>
                                <Text style={styles.sendLabel}>Amount</Text>
                                <View style={styles.amountContainer}>
                                    <TextInput
                                        style={styles.amountInput}
                                        placeholder="0.00"
                                        placeholderTextColor="#8b8f9c"
                                        value={amount}
                                        onChangeText={setAmount}
                                        keyboardType="decimal-pad"
                                    />
                                    <TouchableOpacity style={styles.maxButton}>
                                        <Text style={styles.maxButtonText}>MAX</Text>
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.amountUSD}>≈ $0.00 USD</Text>
                            </View>

                            <View style={styles.sendCard}>
                                <Text style={styles.sendLabel}>Recipient address</Text>
                                <TextInput
                                    style={styles.addressInput}
                                    placeholder="0x... or wallet address"
                                    placeholderTextColor="#8b8f9c"
                                    value={address}
                                    onChangeText={setAddress}
                                />
                                <TouchableOpacity style={styles.scanButton}>
                                    <Text style={styles.scanButtonText}>📷 Scan QR code</Text>
                                </TouchableOpacity>
                            </View>

                            <View style={styles.networkCard}>
                                <Text style={styles.networkLabel}>Network</Text>
                                <TouchableOpacity style={styles.networkSelector}>
                                    <Text style={styles.networkName}>Ethereum (ERC-20)</Text>
                                    <Text style={styles.dropdownSymbol}>▼</Text>
                                </TouchableOpacity>
                                <Text style={styles.networkFee}>Estimated fee: ~$2.50</Text>
                            </View>
                        </View>

                        <View style={styles.recentSection}>
                            <Text style={styles.sectionTitle}>Recent addresses</Text>
                            <View style={styles.recentAddresses}>
                                <TouchableOpacity style={styles.recentAddressCard}>
                                    <View style={styles.recentAddressIcon}>
                                        <Text style={styles.recentAddressIconText}>0x1</Text>
                                    </View>
                                    <Text style={styles.recentAddressText}>0x1234...5678</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.recentAddressCard}>
                                    <View style={styles.recentAddressIcon}>
                                        <Text style={styles.recentAddressIconText}>0x2</Text>
                                    </View>
                                    <Text style={styles.recentAddressText}>0x8765...4321</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </ScrollView>

                    <View style={styles.footer}>
                        <TouchableOpacity 
                            style={[
                                styles.sendButton,
                                (!amount || !address) && styles.sendButtonDisabled
                            ]}
                            disabled={!amount || !address}
                        >
                            <Text style={styles.sendButtonText}>Send Now</Text>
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
    sendBoard: {
        padding: 20,
    },
    sendCard: {
        backgroundColor: '#14181f',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#1c1f26',
    },
    sendLabel: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#8b8f9c',
        marginBottom: 12,
        textTransform: "uppercase",
    },
    assetSelector: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#1c1f26',
        padding: 12,
        borderRadius: 12,
        marginBottom: 12,
    },
    assetSelectorLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    assetIconPlaceholder: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#4ecdc4',
        justifyContent: 'center',
        alignItems: 'center',
    },
    assetIconText: {
        fontSize: 20,
        color: '#0a0c10',
        fontFamily: "MyCustomFont",
    },
    assetSymbol: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        color: '#FFFFFF',
        fontWeight: '600',
    },
    assetName: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#8b8f9c',
    },
    balanceInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#1c1f26',
    },
    balanceLabel: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#8b8f9c',
    },
    balanceValue: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        color: '#4ecdc4',
        fontWeight: '600',
    },
    amountContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
        marginBottom: 12,
    },
    amountInput: {
        flex: 1,
        fontFamily: "MyCustomFont",
        fontSize: 28,
        color: '#FFFFFF',
        padding: 0,
    },
    maxButton: {
        backgroundColor: '#1c1f26',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
    },
    maxButtonText: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#4ecdc4',
        fontWeight: '600',
    },
    amountUSD: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#8b8f9c',
    },
    addressInput: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        color: '#FFFFFF',
        backgroundColor: '#1c1f26',
        padding: 12,
        borderRadius: 12,
        marginBottom: 12,
    },
    scanButton: {
        alignItems: 'center',
        paddingVertical: 8,
    },
    scanButtonText: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        color: '#4ecdc4',
    },
    networkCard: {
        backgroundColor: '#14181f',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#1c1f26',
    },
    networkLabel: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#8b8f9c',
        marginBottom: 12,
        textTransform: "uppercase",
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
    networkFee: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#8b8f9c',
    },
    recentSection: {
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
    recentAddresses: {
        gap: 12,
    },
    recentAddressCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#14181f',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#1c1f26',
    },
    recentAddressIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#1c1f26',
        justifyContent: 'center',
        alignItems: 'center',
    },
    recentAddressIconText: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#4ecdc4',
    },
    recentAddressText: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        color: '#FFFFFF',
        flex: 1,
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
    sendButton: {
        backgroundColor: '#4ecdc4',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
    },
    sendButtonDisabled: {
        backgroundColor: '#1c1f26',
        opacity: 0.5,
    },
    sendButtonText: {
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
