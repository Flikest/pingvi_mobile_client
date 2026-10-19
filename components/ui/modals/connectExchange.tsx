import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

/**
 * ConnectExchangeModal — блокирующая модалка на экране Wallet в режиме CeFi
 * (app/wallet.tsx) вместо баннера-предупреждения.
 *
 * Показывается, если пользователь не добавил API-ключи бирж (OKX / ByBit):
 * без ключей CeFi пользоваться нельзя.
 *
 * Кнопка "Open Settings" ведёт в настройки (обработчик — в app/wallet.tsx),
 * "Not now" закрывает модалку — тогда контент CeFi остаётся заблокирован
 * и вместо него показывается заглушка с кнопкой повторного открытия.
 */
interface ConnectExchangeModalProps {
    visible: boolean;
    /** Закрыть модалку, не открывая настройки. */
    onClose: () => void;
    /** Перейти в настройки для добавления API-ключей. */
    onOpenSettings: () => void;
}

export function ConnectExchangeModal({ visible, onClose, onOpenSettings }: ConnectExchangeModalProps) {
    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            {/* Фон: тап вне карточки — закрыть (контент CeFi всё равно заблокирован) */}
            <Pressable style={styles.backdrop} onPress={onClose}>
                {/* Карточка: перехватывает тапы, чтобы не закрывать модалку */}
                <Pressable style={styles.card} onPress={() => {}}>
                    <View style={styles.iconContainer}>
                        <Ionicons name="key-outline" size={26} color="#4ecdc4" />
                    </View>

                    <Text style={styles.title}>Exchange API keys required</Text>
                    <Text style={styles.message}>
                        CeFi is unavailable without API keys. Connect an exchange account
                        (OKX / ByBit) in Settings to see your balances, history and positions.
                    </Text>

                    <View style={styles.buttonsRow}>
                        <Pressable
                            style={({ pressed }) => [styles.button, styles.cancelButton, pressed && styles.buttonPressed]}
                            onPress={onClose}
                        >
                            <Text style={[styles.buttonText, styles.cancelButtonText]}>Not now</Text>
                        </Pressable>

                        <Pressable
                            style={({ pressed }) => [styles.button, styles.settingsButton, pressed && styles.buttonPressed]}
                            onPress={onOpenSettings}
                        >
                            <Text style={[styles.buttonText, styles.settingsButtonText]}>Open Settings</Text>
                        </Pressable>
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.6)",
        justifyContent: "center",
        alignItems: "center",
    },

    card: {
        width: "85%",
        maxWidth: 320,
        backgroundColor: "#14181f",
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.08)",
        padding: 24,
        paddingTop: 28,
        paddingBottom: 20,
        alignItems: "center",
        gap: 14,
        elevation: 5,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
    },

    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: "rgba(78, 205, 196, 0.12)",
        borderWidth: 1,
        borderColor: "rgba(78, 205, 196, 0.3)",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 2,
    },

    title: {
        fontFamily: "MyCustomFont",
        fontSize: 16,
        fontWeight: "600",
        color: "#ffffff",
        textAlign: "center",
        letterSpacing: 0.2,
    },

    message: {
        fontFamily: "MyCustomFont",
        fontSize: 13,
        fontWeight: "400",
        color: "rgba(255,255,255,0.7)",
        textAlign: "center",
        lineHeight: 19,
    },

    buttonsRow: {
        flexDirection: "row",
        gap: 12,
        marginTop: 8,
        width: "100%",
    },

    button: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
    },

    buttonPressed: {
        opacity: 0.7,
    },

    cancelButton: {
        backgroundColor: "transparent",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.2)",
    },

    settingsButton: {
        backgroundColor: "#4ecdc4",
    },

    buttonText: {
        fontFamily: "MyCustomFont",
        fontSize: 14,
        fontWeight: "600",
        letterSpacing: 0.3,
        textAlign: "center",
    },

    cancelButtonText: {
        color: "#ffffff",
    },
    
    settingsButtonText: {
        color: "#0a0c10",
    },
});
