import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { WalletAccount } from "../../../utils/seed/walletMmkvStorage";

/**
 * Компактный переключатель счёта на экране Wallet: CeFi (биржи) / DeFi (кошелёк).
 *
 * Активный счёт запоминается во внутреннем хранилище и восстанавливается
 * при следующем открытии Wallet (см. hooks/useWalletAccount).
 *
 * DeFi временно отключён: сегмент DeFi не нажимается и помечен плашкой "Soon",
 * открывается только CeFi.
 */
interface WalletAccountSwitcherProps {
    account: WalletAccount;
    onChange: (account: WalletAccount) => void;
}

interface SegmentProps {
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    isActive: boolean;
    onPress: () => void;
    /** Сегмент недоступен (DeFi временно отключён) — нажатие не срабатывает */
    disabled?: boolean;
    /** Текст плашки рядом с заголовком, например "Soon" */
    badge?: string;
}

const Segment: React.FC<SegmentProps> = ({ title, icon, isActive, onPress, disabled, badge }) => (
    <TouchableOpacity
        style={[styles.segment, isActive && styles.segmentActive]}
        activeOpacity={disabled ? 1 : 0.7}
        disabled={disabled}
        onPress={onPress}
    >
        <Ionicons
            name={icon}
            size={13}
            color={disabled ? "#5a5e6b" : isActive ? "#0a0c10" : "#8b8f9c"}
        />
        <Text style={[styles.segmentTitle, isActive && styles.segmentTitleActive, disabled && styles.segmentTitleDisabled]}>
            {title}
        </Text>
        {badge ? <Text style={styles.segmentBadge}>{badge}</Text> : null}
    </TouchableOpacity>
);

export const WalletAccountSwitcher: React.FC<WalletAccountSwitcherProps> = ({
    account,
    onChange,
}) => (
    <View style={styles.container}>
        <View style={styles.track}>
            <Segment
                title="CeFi"
                icon="business-outline"
                isActive={account === "cefi"}
                onPress={() => onChange("cefi")}
            />
            <Segment
                title="DeFi"
                icon="wallet-outline"
                isActive={account === "defi"}
                disabled
                badge="Soon"
                onPress={() => onChange("defi")}
            />
        </View>
    </View>
);

const styles = StyleSheet.create({
    container: {
        alignItems: "center",
        paddingTop: 6,
        zIndex: 1,
    },

    // Трек полностью прозрачный — виден только активный сегмент
    track: {
        flexDirection: "row",
        backgroundColor: "transparent",
        padding: 3,
        gap: 2,
    },

    segment: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: 999,
    },

    segmentActive: {
        backgroundColor: "#4ecdc4",
    },

    segmentTitle: {
        color: "#8b8f9c",
        fontFamily: "MyCustomFont",
        fontSize: 12,
        fontWeight: "600",
    },

    segmentTitleActive: {
        color: "#0a0c10",
    },

    segmentTitleDisabled: {
        color: "#5a5e6b",
    },

    // Плашка "Soon" у отключённого сегмента
    segmentBadge: {
        fontFamily: "MyCustomFont",
        fontSize: 9,
        fontWeight: "600",
        letterSpacing: 0.5,
        color: "#4ecdc4",
        backgroundColor: "rgba(78, 205, 196, 0.15)",
        borderWidth: 1,
        borderColor: "rgba(78, 205, 196, 0.4)",
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 999,
        overflow: "hidden",
    },
});

