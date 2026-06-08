import { useEffect, useRef, useState } from "react";
import { Animated, Image, Pressable, StyleSheet, Text, View } from "react-native";

interface TapBarProps {
    setState: (state: number) => void;
    isVisible: boolean;
    initialTab?: number;
}

export function TapBarInInvestingBagPage({ setState, isVisible, initialTab = 0 }: TapBarProps) {
    const translateY = useRef(new Animated.Value(0)).current;
    const [activeTab, setActiveTab] = useState(initialTab);

    useEffect(() => {
        Animated.spring(translateY, {
            toValue: isVisible ? 0 : 200,
            useNativeDriver: true,
            tension: 80,
            friction: 8,
        }).start();
    }, [isVisible]);

    const handlePress = (index: number) => {
        setActiveTab(index);
        setState(index);
    };

    const tabs = [
        { id: 0, name: 'Assets', icon: 'https://cdn-icons-png.flaticon.com/512/201/201272.png' },
        { id: 1, name: 'History', icon: 'https://cdn-icons-png.flaticon.com/512/2088/2088617.png' },
        { id: 2, name: 'Trade', icon: 'https://cdn-icons-png.flaticon.com/512/3439/3439283.png' },
        { id: 3, name: 'Recommend', icon: 'https://cdn-icons-png.flaticon.com/512/1828/1828970.png' },
    ];

    return(
        <Animated.View 
            style={[
                styles.floatingContainer,
                {
                    transform: [{ translateY }],
                },
            ]}
        >
            <View style={styles.container}>
                {tabs.map((tab) => {
                    const isActive = activeTab === tab.id;
                    
                    return (
                        <Pressable 
                            key={tab.id}
                            onPress={() => handlePress(tab.id)} 
                            style={styles.tabButton}
                        >
                            <View style={[
                                styles.iconWrapper,
                                isActive && styles.iconWrapperActive
                            ]}>
                                <Image 
                                    style={[
                                        styles.icon,
                                        isActive && styles.iconActive
                                    ]} 
                                    source={{uri: tab.icon}}
                                />
                            </View>
                            <Text style={[
                                styles.label,
                                isActive && styles.labelActive
                            ]}>
                                {tab.name}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>
        </Animated.View>
    )
}

const styles = StyleSheet.create({
    floatingContainer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        paddingBottom: 40,
    },
    container: {
        flexDirection: "row",
        backgroundColor: "#14181f",
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 50,
        alignItems: "center",
        justifyContent: "space-evenly",
        borderWidth: 1,
        borderColor: 'rgba(78, 205, 196, 0.15)',
        width: "88%",
    },
    tabButton: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
        paddingVertical: 6,
        borderRadius: 30,
    },
    iconWrapper: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    iconWrapperActive: {
        backgroundColor: '#4ecdc4',
    },
    icon: {
        width: 24,
        height: 24,
        tintColor: '#ffffff',
    },
    iconActive: {
        tintColor: '#0a0c10',
    },
    label: {
        color: "#8b8f9c",
        fontFamily: "MyCustomFont",
        fontSize: 10,
        marginTop: 6,
        textAlign: 'center',
    },
    labelActive: {
        color: "#4ecdc4",
    },
});
