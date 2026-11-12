import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from "react";
import {
    Animated,
    Dimensions,
    Easing,
    PanResponder,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { Topic } from "../../../dto/topics";

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.85;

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

    useEffect(() => {
        if (isVisible) {
            setShouldRender(true);
            isClosingRef.current = false;
        } else {
            isClosingRef.current = true;
            setTimeout(() => {
                if (isClosingRef.current) {
                    setShouldRender(false);
                }
            }, 350);
        }
    }, [isVisible]);

    const panResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_, gestureState) => {
                return isVisible && Math.abs(gestureState.dx) > 10;
            },
            onPanResponderMove: (_, gestureState) => {
                if (gestureState.dx < 0) {
                    const newX = Math.max(-DRAWER_WIDTH, gestureState.dx);
                    drawerAnim.setValue(newX);
                    overlayAnim.setValue(1 + (newX / DRAWER_WIDTH));
                }
            },
            onPanResponderRelease: (_, gestureState) => {
                if (gestureState.dx < -50) {
                    onClose();
                } else {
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

    useEffect(() => {
        if (!isVisible && !shouldRender) {
            // Component is hidden
        }
    }, [isVisible, shouldRender]);

    if (!shouldRender) {
        return null;
    }

    const getTopicIcon = (topicType: string) => {
        switch (topicType) {
            case "voice":
                return <Ionicons name="mic" size={20} color="#ffffff" />;
            case "video":
                return <Ionicons name="videocam" size={20} color="#ffffff" />;
            default:
                return <Ionicons name="chatbubble" size={20} color="#ffffff" />;
        }
    };

    const isEmpty =
        Object.keys(groupedTopics).length === 0 ||
        Object.values(groupedTopics).every(topics => topics.length === 0);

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
                    <View style={styles.drawerHeaderLeft}>
                        <Ionicons name="layers" size={22} color="#ffffff" />
                        <Text style={styles.drawerTitle}>Topics</Text>
                    </View>
                    <TouchableOpacity onPress={onClose} style={styles.drawerCloseButton}>
                        <Ionicons name="close" size={22} color="#ffffff" />
                    </TouchableOpacity>
                </View>

                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.drawerContent}
                >
                    {isEmpty ? (
                        <View style={styles.emptyState}>
                            <Ionicons
                                name="chatbubbles-outline"
                                size={48}
                                color="rgba(255, 255, 255, 0.25)"
                            />
                            <Text style={styles.emptyStateTitle}>No topics</Text>
                            <Text style={styles.emptyStateSubtitle}>
                                Unable to start a conversation
                            </Text>
                        </View>
                    ) : (
                        Object.entries(groupedTopics).map(([dirName, dirTopics]) => (
                            <View key={dirName}>
                                <View style={styles.drawerSectionHeader}>
                                    <Ionicons name="folder" size={16} color="rgba(255,255,255,0.5)" />
                                    <Text style={styles.drawerSectionTitle}>{dirName}</Text>
                                </View>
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
                                            {getTopicIcon(topic.topic_type || "text")}
                                            <Text style={[
                                                styles.drawerTopicName,
                                                selectedTopicId === topic.id && styles.drawerTopicNameActive
                                            ]}>
                                                {topic.name}
                                            </Text>
                                        </View>
                                        {selectedTopicId === topic.id && (
                                            <Ionicons name="checkmark" size={16} color="#ffffff" />
                                        )}
                                    </Pressable>
                                ))}
                            </View>
                        ))
                    )}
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
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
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
        backgroundColor: '#0d0d0d',
        zIndex: 101,
        shadowColor: '#000',
        shadowOffset: {
            width: 4,
            height: 0,
        },
        shadowOpacity: 0.6,
        shadowRadius: 20,
        elevation: 20,
    },
    drawerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 38,
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#141414',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    },
    drawerHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    drawerTitle: {
        fontSize: 20,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    drawerCloseButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    drawerContent: {
        paddingBottom: 30,
    },
    drawerSectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 8,
        marginBottom: 4,
    },
    drawerSectionTitle: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: 'rgba(255, 255, 255, 0.5)',
        fontWeight: '600',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        marginLeft: 10,
    },
    drawerTopicItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 12,
        marginHorizontal: 8,
        borderRadius: 10,
    },
    drawerTopicItemActive: {
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
    },
    drawerTopicContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: 14,
    },
    drawerTopicName: {
        fontSize: 15,
        fontFamily: 'MyCustomFont',
        color: 'rgba(255, 255, 255, 0.75)',
        letterSpacing: 0.3,
        flex: 1,
    },
    drawerTopicNameActive: {
        color: '#ffffff',
        fontWeight: '600',
    },
    emptyState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
        paddingVertical: 80,
    },
    emptyStateTitle: {
        fontSize: 18,
        fontFamily: 'MyCustomFont',
        color: 'rgba(255, 255, 255, 0.7)',
        fontWeight: '600',
        marginTop: 20,
        textAlign: 'center',
    },
    emptyStateSubtitle: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: 'rgba(255, 255, 255, 0.4)',
        marginTop: 8,
        textAlign: 'center',
        letterSpacing: 0.3,
    },
});
