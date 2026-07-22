// TopicsDrawer.tsx
import { Topic } from "@/dto/messenger";
import React, { useEffect, useRef, useState } from "react";
import {
    Animated,
    Dimensions,
    PanResponder,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.8;

export const TopicsDrawer = ({
    isVisible,
    drawerAnim,
    overlayAnim,
    groupedTopics,
    selectedTopicId,
    onSelectTopic,
    onClose,
}: {
    isVisible: boolean;
    drawerAnim: Animated.Value;
    overlayAnim: Animated.Value;
    groupedTopics: { [key: string]: Topic[] };
    selectedTopicId: string | null;
    onSelectTopic: (topicId: string) => void;
    onClose: () => void;
}) => {
    const [shouldRender, setShouldRender] = useState(false);
    const isClosingRef = useRef(false);

    // Управляем рендерингом с учетом анимации
    useEffect(() => {
        if (isVisible) {
            setShouldRender(true);
            isClosingRef.current = false;
        } else {
            // Даем время на анимацию закрытия
            isClosingRef.current = true;
            setTimeout(() => {
                if (isClosingRef.current) {
                    setShouldRender(false);
                }
            }, 350); // Чуть больше длительности анимации
        }
    }, [isVisible]);

    // PanResponder для свайпа на drawer
    const panResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_, gestureState) => {
                return isVisible && Math.abs(gestureState.dx) > 10;
            },
            onPanResponderMove: (_, gestureState) => {
                if (gestureState.dx < 0) {
                    // Свайп влево
                    const newX = Math.max(-DRAWER_WIDTH, gestureState.dx);
                    drawerAnim.setValue(newX);
                    overlayAnim.setValue(1 + (newX / DRAWER_WIDTH));
                }
            },
            onPanResponderRelease: (_, gestureState) => {
                if (gestureState.dx < -50) {
                    // Закрываем при сильном свайпе
                    onClose();
                } else {
                    // Возвращаем обратно с плавностью
                    Animated.parallel([
                        Animated.spring(drawerAnim, {
                            toValue: 0,
                            useNativeDriver: true,
                            tension: 40,
                            friction: 7,
                        }),
                        Animated.timing(overlayAnim, {
                            toValue: 1,
                            duration: 250,
                            useNativeDriver: true,
                            easing: Easing.inOut(Easing.ease),
                        }),
                    ]).start();
                }
            },
        })
    ).current;

    // Слушаем завершение анимации закрытия
    useEffect(() => {
        if (!isVisible && !shouldRender) {
            // Компонент скрыт
        }
    }, [isVisible, shouldRender]);

    // Не рендерим, если скрыт и анимация завершена
    if (!shouldRender) {
        return null;
    }

    return (
        <>
            <Animated.View
                style={[
                    styles.drawerOverlay,
                    {
                        opacity: overlayAnim,
                        pointerEvents: isVisible ? 'auto' : 'none',
                    }
                ]}
            >
                <Pressable
                    style={styles.drawerOverlayTouchable}
                    onPress={onClose}
                />
            </Animated.View>

            <Animated.View
                {...panResponder.panHandlers}
                style={[
                    styles.drawer,
                    {
                        transform: [{ translateX: drawerAnim }],
                    }
                ]}
            >
                <View style={styles.drawerHeader}>
                    <Text style={styles.drawerTitle}>Выберите топик</Text>
                    <TouchableOpacity onPress={onClose} style={styles.drawerCloseButton}>
                        <Text style={styles.drawerCloseText}>✕</Text>
                    </TouchableOpacity>
                </View>

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.drawerContent}
                >
                    {Object.entries(groupedTopics).map(([dirName, dirTopics]) => (
                        <View key={dirName} style={styles.drawerSection}>
                            <Text style={styles.drawerSectionTitle}>📁 {dirName}</Text>
                            {dirTopics.map(topic => (
                                <Pressable
                                    key={topic.id}
                                    onPress={() => onSelectTopic(topic.id)}
                                    style={[
                                        styles.drawerTopicItem,
                                        selectedTopicId === topic.id && styles.drawerTopicItemActive
                                    ]}
                                >
                                    <View style={styles.drawerTopicContent}>
                                        <Text style={styles.drawerTopicIcon}>
                                            {topic.topic_type === "voice" ? "🎤" : "💬"}
                                        </Text>
                                        <Text style={[
                                            styles.drawerTopicName,
                                            selectedTopicId === topic.id && styles.drawerTopicNameActive
                                        ]}>
                                            {topic.name}
                                        </Text>
                                    </View>
                                    {selectedTopicId === topic.id && (
                                        <Text style={styles.checkMark}>✓</Text>
                                    )}
                                </Pressable>
                            ))}
                        </View>
                    ))}
                </ScrollView>
            </Animated.View>
        </>
    );
};

const styles = StyleSheet.create({
    drawerOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        zIndex: 100,
    },
    drawerOverlayTouchable: {
        flex: 1,
    },
    drawer: {
        position: 'absolute',
        top: 0,
        left: 0,
        bottom: 0,
        width: DRAWER_WIDTH,
        backgroundColor: '#14181f',
        zIndex: 101,
        borderRightWidth: 1,
        borderRightColor: 'rgba(255, 255, 255, 0.05)',
        shadowColor: '#000',
        shadowOffset: {
            width: 2,
            height: 0,
        },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 10,
    },
    drawerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 60,
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#1a1f26',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    drawerTitle: {
        fontSize: 20,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
    },
    drawerCloseButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    drawerCloseText: {
        color: '#ffffff',
        fontSize: 18,
    },
    drawerContent: {
        paddingBottom: 30,
    },
    drawerSection: {
        marginTop: 16,
    },
    drawerSectionTitle: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        fontWeight: '600',
        letterSpacing: 0.3,
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: 'rgba(78, 205, 196, 0.1)',
        marginBottom: 4,
    },
    drawerTopicItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    drawerTopicItemActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.15)',
    },
    drawerTopicContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    drawerTopicIcon: {
        fontSize: 20,
        marginRight: 12,
    },
    drawerTopicName: {
        fontSize: 15,
        fontFamily: 'MyCustomFont',
        color: '#e0e0e0',
        letterSpacing: 0.2,
        flex: 1,
    },
    drawerTopicNameActive: {
        color: '#4ecdc4',
    },
    checkMark: {
        fontSize: 12,
        color: 'rgba(148, 163, 184, 0.85)',
        fontWeight: '400',
    },
});
