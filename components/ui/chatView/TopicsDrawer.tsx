// components/ui/chatView/TopicsDrawer.tsx
import { useMessengerWebSocket } from "@/context/WebSocketMessengerContext";
import { useUsersInChat } from "@/store/useUsersInChat";
import { useVoiceStore } from "@/store/useVoiceStore";
import { Ionicons } from '@expo/vector-icons';
import { useParticipants } from "@livekit/react-native";
import React, { useEffect, useRef, useState } from "react";
import {
    Alert,
    Animated,
    Dimensions,
    Easing,
    Image,
    PanResponder,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { Topic, VoiceUserState } from "../../../dto/topics";

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.85;

class RoomBoundary extends React.Component<
    { children: React.ReactNode },
    { hasError: boolean }
> {
    state = { hasError: false };
    static getDerivedStateFromError() {
        return { hasError: true };
    }
    componentDidCatch(error: Error) {
        console.log("[RoomBoundary] suppressed:", error.message);
    }
    render() {
        return this.state.hasError ? null : this.props.children;
    }
}

const renderVoiceParticipantRow = ({
    key,
    userId,
    membersInChat,
    participantName,
    isSpeaking = false,
    isMuted = false,
    isDeafened = false,
    isLocal = false,
}: {
    key?: string;
    userId: string;
    membersInChat: Map<string, any>;
    participantName?: string;
    isSpeaking?: boolean;
    isMuted?: boolean;
    isDeafened?: boolean;
    isLocal?: boolean;
}) => {
    const member = membersInChat.get(userId);

    const resolvedName =
        member?.username ||
        member?.name ||
        member?.full_name ||
        participantName;

    const displayName = resolvedName || (isLocal ? "me" : userId);
    const avatarUrl = member?.avatar_url || member?.avatar;

    return (
        <View key={key} style={styles.participantItem}>
            <View style={styles.participantInfo}>
                <View
                    style={[
                        styles.participantAvatar,
                        isSpeaking && styles.participantAvatarSpeaking,
                    ]}
                >
                    {avatarUrl ? (
                        <Image
                            source={{ uri: avatarUrl }}
                            style={styles.participantAvatarImage}
                        />
                    ) : (
                        <Ionicons
                            name="person"
                            size={12}
                            color="rgba(255, 255, 255, 0.7)"
                        />
                    )}
                </View>

                <Text
                    style={[
                        styles.participantName,
                        isSpeaking && styles.participantNameSpeaking,
                    ]}
                    numberOfLines={1}
                >
                    {displayName}
                    {isLocal && resolvedName ? " (me)" : ""}
                </Text>
            </View>

            <View style={styles.participantStatuses}>
                {isMuted && (
                    <Ionicons name="mic-off" size={14} color="#ff6b6b" />
                )}
                {isDeafened && (
                    <Ionicons name="volume-mute" size={14} color="#ff6b6b" />
                )}
            </View>
        </View>
    );
};

const ActiveRoomParticipants = ({
    fallbackParticipants = [],
    membersInChat,
}: {
    fallbackParticipants?: VoiceUserState[];
    membersInChat: Map<string, any>;
}) => {
    const participants = useParticipants();
    const validParticipants = participants.filter((p) => Boolean(p.identity));

    if (validParticipants.length === 0) {
        return null;
    }

    return (
        <View style={styles.participantsList}>
            {validParticipants.map((p) => {
                const state = fallbackParticipants.find((fp) => fp.UserID === p.identity);
                return renderVoiceParticipantRow({
                    key: p.sid || p.identity,
                    userId: p.identity,
                    membersInChat,
                    participantName: p.name,
                    isSpeaking: p.isSpeaking,
                    isLocal: p.isLocal,
                    isMuted: !p.isMicrophoneEnabled || state?.Muted,
                    isDeafened: state?.Deafened,
                });
            })}
        </View>
    );
};

export const TopicsDrawer = ({
    isVisible,
    drawerAnim,
    overlayAnim,
    groupedTopics,
    selectedTopicId,
    communityName,
    onSelectTopic,
    onClose,
}: {
    isVisible: boolean;
    drawerAnim: Animated.Value;
    overlayAnim: Animated.Value;
    groupedTopics: { [key: string]: Topic[] };
    selectedTopicId: string | null;
    communityName?: string;
    onSelectTopic: (topicId: string) => void;
    onClose: () => void;
}) => {
    const [shouldRender, setShouldRender] = useState(false);
    const isClosingRef = useRef(false);

    const join = useVoiceStore((s) => s.join);
    const leave = useVoiceStore((s) => s.leave);
    const activeRoomId = useVoiceStore((s) => s.activeRoomId);
    const isRoomReady = useVoiceStore((s) => s.isRoomReady);
    const membersInChat = useUsersInChat((s) => s.membersInChat);

    const { isReady, sendData, subscribe } = useMessengerWebSocket();
    const [participantsByRoom, setParticipantsByRoom] = useState<Record<string, VoiceUserState[]>>({});

    useEffect(() => {
        const initial: Record<string, VoiceUserState[]> = {};
        Object.values(groupedTopics).forEach((topics) => {
            topics.forEach((t) => {
                if (t.topic_type === "voice" || t.topic_type === "video") {
                    initial[t.id] = (t.room_participants || []).filter((p) => Boolean(p.UserID));
                }
            });
        });
        setParticipantsByRoom(initial);
    }, [groupedTopics]);

    useEffect(() => {
        const unsubscribe = subscribe((_, parsed) => {
            if (!parsed || !parsed.operation || !parsed.message) return;
            const roomId = parsed.message.chat_id;
            const userId = parsed.message.sender_id;
            if (!roomId || !userId) return;
            const voiceOps = [
                "join_room", "leave_room", "mute", "unmute",
                "listen_turn_on", "listen_turn_off",
            ];
            if (!voiceOps.includes(parsed.operation)) return;

            setParticipantsByRoom((prev) => {
                const currentList = prev[roomId] || [];
                switch (parsed.operation) {
                    case "join_room": {
                        const exists = currentList.some((u) => u.UserID === userId);
                        if (exists) return prev;
                        return {
                            ...prev,
                            [roomId]: [...currentList, { UserID: userId, Muted: false, Deafened: false }],
                        };
                    }
                    case "leave_room":
                        return { ...prev, [roomId]: currentList.filter((u) => u.UserID !== userId) };
                    case "mute":
                        return { ...prev, [roomId]: currentList.map((u) => u.UserID === userId ? { ...u, Muted: true } : u) };
                    case "unmute":
                        return { ...prev, [roomId]: currentList.map((u) => u.UserID === userId ? { ...u, Muted: false } : u) };
                    case "listen_turn_on":
                        return { ...prev, [roomId]: currentList.map((u) => u.UserID === userId ? { ...u, Deafened: false } : u) };
                    case "listen_turn_off":
                        return { ...prev, [roomId]: currentList.map((u) => u.UserID === userId ? { ...u, Deafened: true } : u) };
                    default:
                        return prev;
                }
            });
        });
        return unsubscribe;
    }, [subscribe]);

    useEffect(() => {
        if (isVisible) {
            setShouldRender(true);
            isClosingRef.current = false;
        } else {
            isClosingRef.current = true;
            setTimeout(() => {
                if (isClosingRef.current) setShouldRender(false);
            }, 350);
        }
    }, [isVisible]);

    const panResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_, gestureState) => isVisible && Math.abs(gestureState.dx) > 10,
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
                        Animated.spring(drawerAnim, { toValue: 0, useNativeDriver: true, tension: 40, friction: 7 }),
                        Animated.timing(overlayAnim, { toValue: 1, duration: 250, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
                    ]).start();
                }
            },
        })
    ).current;

    if (!shouldRender) return null;

    const sendRoomEvent = (operation: "join_room" | "leave_room", roomId: string) => {
        if (!isReady) {
            console.warn("[TopicsDrawer] WS not ready, skip", operation, roomId);
            return;
        }
        sendData({
            operation,
            message: {
                id: "", channel_id: undefined, chat_id: roomId, sender_id: "",
                message: "", is_my: false, is_system: false, reply_to_id: "",
                created_at: "", updated_at: undefined,
            },
            reaction: { id: "", chat_id: "", user_id: "", message_id: "", reaction: "", sended_at: "" },
            status: "", statuses: [],
        });
    };

    const getTopicIcon = (topicType: string) => {
        switch (topicType) {
            case "voice": return <Ionicons name="mic" size={20} color="#ffffff" />;
            case "video": return <Ionicons name="videocam" size={20} color="#ffffff" />;
            default: return <Ionicons name="chatbubble" size={20} color="#ffffff" />;
        }
    };

    const handleTopicPress = async (topic: Topic) => {
        console.log("[TopicsDrawer] handleTopicPress", topic.id, topic.topic_type);
        if (topic.topic_type === "text") { onSelectTopic(topic.id); return; }
        const isVoiceType = topic.topic_type === "voice" || topic.topic_type === "video";
        if (!isVoiceType) { onSelectTopic(topic.id); return; }

        if (activeRoomId === topic.id) {
            sendRoomEvent("leave_room", topic.id);
            void leave();
            return;
        }

        onClose();
        if (!topic.id) { Alert.alert("Не удалось войти", "Некорректный топик"); return; }

        const previousRoomId = activeRoomId;
        try {
            await join(topic.id, `${communityName ?? "Channel"} · ${topic.name}`);
            if (previousRoomId && previousRoomId !== topic.id) {
                sendRoomEvent("leave_room", previousRoomId);
            }
            sendRoomEvent("join_room", topic.id);
        } catch (e: any) {
            Alert.alert("Не удалось войти в комнату", e?.message ?? String(e));
        }
    };

    const isEmpty =
        Object.keys(groupedTopics).length === 0 ||
        Object.values(groupedTopics).every(topics => topics.length === 0);

    return (
        <>
            <Animated.View
                style={[styles.drawerOverlay, { opacity: overlayAnim, pointerEvents: isVisible ? 'auto' : 'none' }]}
            >
                <Pressable style={styles.drawerOverlayTouchable} onPress={onClose} />
            </Animated.View>

            <Animated.View
                {...panResponder.panHandlers}
                style={[styles.drawer, { transform: [{ translateX: drawerAnim }] }]}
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

                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.drawerContent}>
                    {isEmpty ? (
                        <View style={styles.emptyState}>
                            <Ionicons name="chatbubbles-outline" size={48} color="rgba(255, 255, 255, 0.25)" />
                            <Text style={styles.emptyStateTitle}>No topics</Text>
                            <Text style={styles.emptyStateSubtitle}>Unable to start a conversation</Text>
                        </View>
                    ) : (
                        Object.entries(groupedTopics).map(([dirName, dirTopics]) => (
                            <View key={dirName}>
                                <View style={styles.drawerSectionHeader}>
                                    <Ionicons name="folder" size={16} color="rgba(255,255,255,0.5)" />
                                    <Text style={styles.drawerSectionTitle}>{dirName}</Text>
                                </View>
                                {dirTopics.map(topic => {
                                    const isSelected = selectedTopicId === topic.id;
                                    const isActiveVoice = topic.topic_type !== "text" && activeRoomId === topic.id;
                                    const validRoomParticipants = (
                                        participantsByRoom[topic.id] ?? topic.room_participants ?? []
                                    ).filter((p) => Boolean(p.UserID));

                                    return (
                                        <View key={topic.id}>
                                            <Pressable
                                                onPress={() => handleTopicPress(topic)}
                                                style={[styles.drawerTopicItem, isSelected && styles.drawerTopicItemActive]}
                                            >
                                                <View style={styles.drawerTopicContent}>
                                                    {getTopicIcon(topic.topic_type || "text")}
                                                    <Text style={[styles.drawerTopicName, isSelected && styles.drawerTopicNameActive]}>
                                                        {topic.name}
                                                    </Text>
                                                </View>
                                                {isSelected && <Ionicons name="checkmark" size={16} color="#ffffff" />}
                                            </Pressable>

                                            {isActiveVoice && isRoomReady && (
                                                <RoomBoundary>
                                                    <ActiveRoomParticipants
                                                        fallbackParticipants={validRoomParticipants}
                                                        membersInChat={membersInChat}
                                                    />
                                                </RoomBoundary>
                                            )}

                                            {!isActiveVoice &&
                                                (topic.topic_type === "voice" || topic.topic_type === "video") &&
                                                validRoomParticipants.length > 0 && (
                                                    <View style={styles.participantsList}>
                                                        {validRoomParticipants.map((participant) =>
                                                            renderVoiceParticipantRow({
                                                                key: participant.UserID,
                                                                userId: participant.UserID,
                                                                membersInChat,
                                                                isMuted: participant.Muted,
                                                                isDeafened: participant.Deafened,
                                                            })
                                                        )}
                                                    </View>
                                                )}
                                        </View>
                                    );
                                })}
                            </View>
                        ))
                    )}
                </ScrollView>
            </Animated.View>
        </>
    );
};

const styles = StyleSheet.create({
    drawerOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.85)', zIndex: 100 },
    drawerOverlayTouchable: { flex: 1 },
    drawer: { position: 'absolute', top: 0, left: 0, bottom: 0, width: DRAWER_WIDTH, backgroundColor: '#0d0d0d', zIndex: 101, shadowColor: '#000', shadowOffset: { width: 4, height: 0 }, shadowOpacity: 0.6, shadowRadius: 20, elevation: 20 },
    drawerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 38, paddingHorizontal: 20, paddingVertical: 16, backgroundColor: '#141414', borderBottomWidth: 1, borderBottomColor: 'rgba(255, 255, 255, 0.06)' },
    drawerHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    drawerTitle: { fontSize: 20, fontFamily: 'MyCustomFont', color: '#ffffff', fontWeight: '700', letterSpacing: 0.5 },
    drawerCloseButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255, 255, 255, 0.06)', justifyContent: 'center', alignItems: 'center' },
    drawerContent: { paddingBottom: 30 },
    drawerSectionHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 8, marginBottom: 4 },
    drawerSectionTitle: { fontSize: 13, fontFamily: 'MyCustomFont', color: 'rgba(255, 255, 255, 0.5)', fontWeight: '600', letterSpacing: 0.8, textTransform: 'uppercase', marginLeft: 10 },
    drawerTopicItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, marginHorizontal: 8, borderRadius: 10 },
    drawerTopicItemActive: { backgroundColor: 'rgba(255, 255, 255, 0.06)' },
    drawerTopicContent: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 14 },
    drawerTopicName: { fontSize: 15, fontFamily: 'MyCustomFont', color: 'rgba(255, 255, 255, 0.75)', letterSpacing: 0.3, flex: 1 },
    drawerTopicNameActive: { color: '#ffffff', fontWeight: '600' },
    participantsList: { paddingLeft: 48, paddingRight: 20, paddingTop: 4, paddingBottom: 8, gap: 6 },
    participantItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4 },
    participantInfo: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 },
    participantAvatar: { width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(255, 255, 255, 0.1)', justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, borderColor: 'transparent', overflow: 'hidden' },
    participantAvatarSpeaking: { borderColor: '#4ecdc4' },
    participantAvatarImage: { width: '100%', height: '100%' },
    participantName: { fontSize: 13, fontFamily: 'MyCustomFont', color: 'rgba(255, 255, 255, 0.65)', flex: 1 },
    participantNameSpeaking: { color: '#ffffff', fontWeight: '600' },
    participantStatuses: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, paddingVertical: 80 },
    emptyStateTitle: { fontSize: 18, fontFamily: 'MyCustomFont', color: 'rgba(255, 255, 255, 0.7)', fontWeight: '600', marginTop: 20, textAlign: 'center' },
    emptyStateSubtitle: { fontSize: 14, fontFamily: 'MyCustomFont', color: 'rgba(255, 255, 255, 0.4)', marginTop: 8, textAlign: 'center', letterSpacing: 0.3 },
});
