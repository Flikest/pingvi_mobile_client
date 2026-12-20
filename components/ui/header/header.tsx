import { Ionicons } from "@expo/vector-icons";
import { Link, usePathname } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NavigationModal } from "../modals/NavigationModal";

interface HeaderProps {
    isSyncing?: boolean;
}

export function Header({ isSyncing = false }: HeaderProps) {
    const pathname = usePathname();
    const [modalVisible, setModalVisible] = useState(false);
    const insets = useSafeAreaInsets();

    return (
        <>
            <View style={[headerStyles.headerContainer, { paddingTop: insets.top }]}>
                <View style={headerStyles.headerContent}>
                    <TouchableOpacity 
                        activeOpacity={0.7}
                        onPress={() => setModalVisible(true)}
                        style={headerStyles.burgerButton}
                    >
                        <Ionicons name="menu" size={26} color="#ffffff" />
                    </TouchableOpacity>

                    <Link href="/" asChild>
                        <TouchableOpacity activeOpacity={0.7}>
                            <Text style={headerStyles.logoText}>
                                PingVi
                            </Text>
                        </TouchableOpacity>
                    </Link>

                    <View style={headerStyles.rightContainer}>
                        {isSyncing && (
                            <View style={headerStyles.syncBadge}>
                                <ActivityIndicator size="small" color="#8e8e93" />
                                <Text style={headerStyles.syncText}>
                                    Synchronization...
                                </Text>
                            </View>
                        )}
                    </View>
                </View>
            </View>

            <NavigationModal 
                visible={modalVisible}
                onClose={() => setModalVisible(false)}
                currentPath={pathname}
            />
        </>
    );
}

const headerStyles = StyleSheet.create({
    headerContainer: {
        backgroundColor: '#0a0a0b',
        paddingBottom: 6,
        paddingHorizontal: 16,
        width: "100%",
        zIndex: 100,
    },

    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 40,
        gap: 10,
    },

    burgerButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },

    logoText: {
        fontSize: 18,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '700',
        letterSpacing: 0.6,
    },

    rightContainer: {
        flex: 1,
        flexDirection: 'row',
        justifyContent: 'flex-end',
        alignItems: 'center',
    },

    syncBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },

    syncText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#8e8e93',
    },
});
