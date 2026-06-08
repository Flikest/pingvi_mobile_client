import { useState } from "react"
import { Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native"

export function SwapCrypto(props: {modalVisible: boolean, setModalVisible: (visible: boolean) => void}) {
    const [sortedValue, setSortedValue] = useState<string | null>(null) 
    const [netValuem, setNetValue] = useState<string | null>(null)
    const [timeframeValue, setTimeframeValue] = useState<string | null>(null)
    const [activeFilter, setActiveFilter] = useState<string>("sort")

    const filterOptions = [
        { id: "sort", label: "Sort" },
        { id: "net", label: "Net" },
        { id: "timeframe", label: "Time frame" }
    ]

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
                            <Text style={styles.headerTitle}>Swap</Text>
                            <View style={styles.placeholder} />
                        </View>

                        <View style={styles.swapBoard}>
                            <View style={styles.swapCard}>
                                <Text style={styles.swapLabel}>You pay</Text>
                                <View style={styles.swapAmountContainer}>
                                    <Text style={styles.swapAmount}>0.00</Text>
                                    <TouchableOpacity style={styles.currencySelector}>
                                        <Text style={styles.currencyText}>ETH</Text>
                                        <Text style={styles.dropdownSymbol}>▼</Text>
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.balanceText}>Balance: 0.00 ETH</Text>
                            </View>

                            <View style={styles.swapIconWrapper}>
                                <TouchableOpacity style={styles.swapIconContainer}>
                                    <Image source={require("@/assets/images/swap.png")} style={styles.swapIcon} />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.swapCard}>
                                <Text style={styles.swapLabel}>You receive</Text>
                                <View style={styles.swapAmountContainer}>
                                    <Text style={styles.swapAmount}>0.00</Text>
                                    <TouchableOpacity style={styles.currencySelector}>
                                        <Text style={styles.currencyText}>USDC</Text>
                                        <Text style={styles.dropdownSymbol}>▼</Text>
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.balanceText}>≈ $0.00 USD</Text>
                            </View>
                        </View>

                        <View style={styles.popularSection}>
                            <Text style={styles.sectionTitle}>Popular</Text>
                            
                            <View style={styles.filterTabs}>
                                {filterOptions.map((option) => (
                                    <TouchableOpacity
                                        key={option.id}
                                        style={[
                                            styles.filterTab,
                                            activeFilter === option.id && styles.filterTabActive
                                        ]}
                                        onPress={() => setActiveFilter(option.id)}
                                    >
                                        <Text style={[
                                            styles.filterText,
                                            activeFilter === option.id && styles.filterTextActive
                                        ]}>
                                            {option.label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>

                            <View style={styles.offersList}>
                                {/* TODO: Display all offers from CEX exchange based on parameters */}
                                <View style={styles.offerCard}>
                                    <View style={styles.offerHeader}>
                                        <View style={styles.offerPair}>
                                            <Text style={styles.offerFrom}>ETH</Text>
                                            <Text style={styles.offerArrow}>→</Text>
                                            <Text style={styles.offerTo}>USDC</Text>
                                        </View>
                                        <Text style={styles.offerRate}>1 ETH = 3,245.50 USDC</Text>
                                    </View>
                                    <View style={styles.offerDetails}>
                                        <Text style={styles.offerProvider}>Binance</Text>
                                        <Text style={styles.offerPrice}>$3,245.50</Text>
                                    </View>
                                </View>

                                <View style={styles.offerCard}>
                                    <View style={styles.offerHeader}>
                                        <View style={styles.offerPair}>
                                            <Text style={styles.offerFrom}>ETH</Text>
                                            <Text style={styles.offerArrow}>→</Text>
                                            <Text style={styles.offerTo}>USDC</Text>
                                        </View>
                                        <Text style={styles.offerRate}>1 ETH = 3,241.20 USDC</Text>
                                    </View>
                                    <View style={styles.offerDetails}>
                                        <Text style={styles.offerProvider}>Coinbase</Text>
                                        <Text style={styles.offerPrice}>$3,241.20</Text>
                                    </View>
                                </View>
                            </View>
                        </View>
                    </ScrollView>

                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.swapButton}>
                            <Text style={styles.swapButtonText}>Review Swap</Text>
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
    swapBoard: {
        padding: 20,
        position: 'relative',
    },
    swapCard: {
        backgroundColor: '#14181f',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: '#1c1f26',
    },
    swapLabel: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#8b8f9c',
        marginBottom: 12,
        textTransform: "uppercase",
    },
    swapAmountContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    swapAmount: {
        fontFamily: "MyCustomFont",
        fontSize: 28,
        color: '#FFFFFF',
        fontWeight: '600',
    },
    currencySelector: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1c1f26',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        gap: 8,
    },
    currencyText: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        color: '#FFFFFF',
    },
    dropdownSymbol: {
        color: '#8b8f9c',
        fontSize: 12,
        fontFamily: "MyCustomFont",
    },
    balanceText: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#8b8f9c',
    },
    swapIconWrapper: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'box-none',
        zIndex: 1,
    },
    swapIconContainer: {
        backgroundColor: '#4ecdc4',
        borderRadius: 40,
        padding: 12,
        shadowColor: '#4ecdc4',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 10,
        elevation: 5,
    },
    swapIcon: {
        width: 24,
        height: 24,
        tintColor: '#0a0c10',
    },
    popularSection: {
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
    filterTabs: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 20,
    },
    filterTab: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#14181f',
        borderWidth: 1,
        borderColor: '#1c1f26',
    },
    filterTabActive: {
        backgroundColor: '#4ecdc4',
        borderColor: '#4ecdc4',
    },
    filterText: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        color: '#8b8f9c',
    },
    filterTextActive: {
        color: '#0a0c10',
    },
    offersList: {
        gap: 12,
    },
    offerCard: {
        backgroundColor: '#14181f',
        borderRadius: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#1c1f26',
    },
    offerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    offerPair: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    offerFrom: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        color: '#FFFFFF',
        fontWeight: '600',
    },
    offerArrow: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        color: '#4ecdc4',
    },
    offerTo: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        color: '#FFFFFF',
        fontWeight: '600',
    },
    offerRate: {
        fontFamily: "MyCustomFont",
        fontSize: 12,
        color: '#8b8f9c',
    },
    offerDetails: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: '#1c1f26',
    },
    offerProvider: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        color: '#4ecdc4',
    },
    offerPrice: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        color: '#FFFFFF',
        fontWeight: '600',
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
    swapButton: {
        backgroundColor: '#4ecdc4',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
    },
    swapButtonText: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        color: '#0a0c10',
        textTransform: "uppercase",
        fontWeight: '600',
    },
})
