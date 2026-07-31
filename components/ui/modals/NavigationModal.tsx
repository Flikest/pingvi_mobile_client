import { Ionicons } from "@expo/vector-icons";
import { Link } from "expo-router";
import { useEffect, useRef } from "react";
import {
    Animated,
    Dimensions,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width } = Dimensions.get('window');

interface NavigationModalProps {
    visible: boolean;
    onClose: () => void;
    currentPath: string;
}

const navItems = [
    { path: '/wallet', label: 'Wallet', icon: 'wallet' },
    { path: '/market', label: 'Market', icon: 'trending-up' },
    { path: '/profile', label: 'Profile', icon: 'person' },
];

const settingsItems = [
    { path: '/settings', label: 'Settings', icon: 'settings' },
];

export function NavigationModal({ visible, onClose, currentPath }: NavigationModalProps) {
    const insets = useSafeAreaInsets();
    const translateY = useRef(new Animated.Value(-12)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.95)).current;

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.spring(translateY, {
                    toValue: 0,
                    useNativeDriver: true,
                    tension: 300,
                    friction: 22,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 1,
                    duration: 160,
                    useNativeDriver: true,
                }),
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    useNativeDriver: true,
                    tension: 300,
                    friction: 22,
                }),
            ]).start();
        } else {
            Animated.parallel([
                Animated.spring(translateY, {
                    toValue: -12,
                    useNativeDriver: true,
                    tension: 300,
                    friction: 22,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 0,
                    duration: 120,
                    useNativeDriver: true,
                }),
                Animated.spring(scaleAnim, {
                    toValue: 0.95,
                    useNativeDriver: true,
                    tension: 300,
                    friction: 22,
                }),
            ]).start();
        }
    }, [visible]);

    const handleNavigation = (path: string) => {
        onClose();
    };

    if (!visible) return null;

    return (
        <Modal
            transparent
            visible={visible}
            animationType="none"
            onRequestClose={onClose}
            statusBarTranslucent={true}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.overlay}>
                    <Animated.View 
                        style={[
                            styles.modalContainer,
                            {
                                top: insets.top + 56,
                                opacity: opacityAnim,
                                transform: [
                                    { translateY: translateY },
                                    { scale: scaleAnim }
                                ],
                            }
                        ]}
                    >
                        <TouchableWithoutFeedback>
                            <View style={styles.modalContent}>
                                {/* Стрелочка сверху */}
                                <View style={styles.arrowContainer}>
                                    <View style={styles.arrow} />
                                </View>

                                {/* Основные пункты навигации */}
                                <View style={styles.navList}>
                                    {navItems.map((item) => {
                                        const isActive = currentPath === item.path;
                                        return (
                                            <Link 
                                                key={item.path}
                                                href={item.path}
                                                asChild
                                            >
                                                <TouchableOpacity 
                                                    onPress={() => handleNavigation(item.path)}
                                                    style={[
                                                        styles.navItem,
                                                        isActive && styles.navItemActive
                                                    ]}
                                                    activeOpacity={0.6}
                                                >
                                                    <View style={styles.navItemContent}>
                                                        <View style={[
                                                            styles.iconWrapper,
                                                            isActive && styles.iconWrapperActive
                                                        ]}>
                                                            <Ionicons 
                                                                name={item.icon as any} 
                                                                size={20} 
                                                                color={isActive ? '#c2a521' : '#ffffff'} 
                                                            />
                                                        </View>
                                                        <Text style={[
                                                            styles.navItemLabel,
                                                            isActive && styles.navItemLabelActive
                                                        ]}>
                                                            {item.label}
                                                        </Text>
                                                    </View>
                                                    {isActive && (
                                                        <View style={styles.activeIndicator} />
                                                    )}
                                                </TouchableOpacity>
                                            </Link>
                                        );
                                    })}
                                </View>

                                {/* Разделитель */}
                                <View style={styles.divider} />

                                {/* Настройки */}
                                <View style={styles.settingsList}>
                                    {settingsItems.map((item) => {
                                        const isActive = currentPath === item.path;
                                        return (
                                            <Link 
                                                key={item.path}
                                                href={item.path}
                                                asChild
                                            >
                                                <TouchableOpacity 
                                                    onPress={() => handleNavigation(item.path)}
                                                    style={[
                                                        styles.navItem,
                                                        isActive && styles.navItemActive
                                                    ]}
                                                    activeOpacity={0.6}
                                                >
                                                    <View style={styles.navItemContent}>
                                                        <View style={[
                                                            styles.iconWrapper,
                                                            isActive && styles.iconWrapperActive
                                                        ]}>
                                                            <Ionicons 
                                                                name={item.icon as any} 
                                                                size={20} 
                                                                color={isActive ? '#c2a521' : '#ffffff'} 
                                                            />
                                                        </View>
                                                        <Text style={[
                                                            styles.navItemLabel,
                                                            isActive && styles.navItemLabelActive
                                                        ]}>
                                                            {item.label}
                                                        </Text>
                                                    </View>
                                                    {isActive && (
                                                        <View style={styles.activeIndicator} />
                                                    )}
                                                </TouchableOpacity>
                                            </Link>
                                        );
                                    })}
                                </View>
                            </View>
                        </TouchableWithoutFeedback>
                    </Animated.View>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    modalContainer: {
        position: 'absolute',
        left: 16,
        width: 200,
        backgroundColor: '#1c1c1e',
        borderRadius: 14,
        borderWidth: 0.5,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 10,
        },
        shadowOpacity: 0.4,
        shadowRadius: 20,
        elevation: 12,
    },
    arrowContainer: {
        alignItems: 'center',
        marginTop: -1,
        height: 10,
        overflow: 'hidden',
    },
    arrow: {
        width: 12,
        height: 12,
        backgroundColor: '#1c1c1e',
        transform: [{ rotate: '45deg' }],
        borderWidth: 0.5,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        borderBottomWidth: 0,
        borderRightWidth: 0,
        marginTop: -6,
    },
    modalContent: {
        paddingVertical: 6,
        paddingHorizontal: 6,
    },
    navList: {
        gap: 2,
    },
    settingsList: {
        gap: 2,
    },
    navItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 9,
        paddingHorizontal: 12,
        borderRadius: 8,
    },
    navItemActive: {
        backgroundColor: 'rgba(194, 165, 33, 0.08)',
    },
    navItemContent: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    iconWrapper: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
    },
    iconWrapperActive: {
        backgroundColor: 'rgba(194, 165, 33, 0.12)',
        borderColor: 'rgba(194, 165, 33, 0.15)',
    },
    navItemLabel: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#d4d4d4',
        letterSpacing: 0.2,
        fontWeight: '500',
    },
    navItemLabelActive: {
        color: '#c2a521',
        fontWeight: '600',
    },
    activeIndicator: {
        width: 3,
        height: 20,
        borderRadius: 2,
        backgroundColor: '#c2a521',
        position: 'absolute',
        right: 12,
        top: '50%',
        marginTop: -10,
    },
    divider: {
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        marginVertical: 4,
        marginHorizontal: 12,
    },
});
