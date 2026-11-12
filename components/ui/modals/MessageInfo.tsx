import { ChannelMember } from '@/dto/channels';
import { GroupMember } from '@/dto/group';
import { PersonalChat } from '@/dto/personalChat';
import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    Animated,
    Dimensions,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Message } from "../../../dto/messages";
import { Reaction } from '../../../dto/messenger';
import { formatMessageTime } from '../../../shared/timeFormat';
import { useReactionsInChat } from '../../../store/useReactions';
import { useUsersInChat } from '../../../store/useUsersInChat';
import { CompactEmojiPicker } from './CompactEmojiPicker';

interface MessageInfoPopupProps {
    type: 'channel' | 'group' | 'personal_chat';
    visible: boolean;
    message: Message;
    /** Координаты сообщения в окне (из measureInWindow) */
    anchor: { x: number; y: number; width: number; height: number };
    onClose: () => void;
    onSendReaction: (emoji: string) => void;
    onCopy: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

const QUICK_REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '🔥'];
const POPUP_WIDTH = 240;
const POPUP_MARGIN = 12;
const SIDE_GAP = 8;
const SECTION_GAP = 6;
const ESTIMATED_HEIGHT = 340;

export const MessageInfoPopup: React.FC<MessageInfoPopupProps> = ({
    type,
    visible,
    message,
    anchor,
    onClose,
    onSendReaction,
    onCopy,
    onEdit,
    onDelete,
}) => {
    const usersInChat = useUsersInChat((s) => s.membersInChat);
    const reactionsInChat = useReactionsInChat((s) => s.reactions);
    const [isExpanded, setIsExpanded] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [copied, setCopied] = useState(false);
    const [popupHeight, setPopupHeight] = useState(ESTIMATED_HEIGHT);

    const scale = useRef(new Animated.Value(0.92)).current;
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (!visible) {
            setIsExpanded(false);
            setShowEmojiPicker(false);
            setCopied(false);
            return;
        }
        scale.setValue(0.92);
        opacity.setValue(0);
        Animated.parallel([
            Animated.spring(scale, {
                toValue: 1,
                useNativeDriver: true,
                friction: 7,
                tension: 120,
            }),
            Animated.timing(opacity, {
                toValue: 1,
                duration: 140,
                useNativeDriver: true,
            }),
        ]).start();
    }, [visible, scale, opacity]);

    // Позиционирование «около сообщения», как в Telegram:
    // - чужое сообщение → попап справа от него, выровнен по верхнему краю сообщения;
    // - своё сообщение  → попап слева от него, тоже по верхнему краю;
    // - по горизонтали clamp по краям экрана;
    // - по вертикали: верх = верх сообщения, но если попап не влезает снизу —
    //   сдвигаем вверх, чтобы он целиком поместился.
    const { left, top } = useMemo(() => {
        const screen = Dimensions.get('window');
        const h = popupHeight;

        // Горизонталь: сбоку от сообщения
        let x: number;
        if (message.is_my) {
            // своё сообщение (справа) → попап слева от него
            x = anchor.x - POPUP_WIDTH - SIDE_GAP;
        } else {
            // чужое сообщение (слева) → попап справа от него
            x = anchor.x + anchor.width + SIDE_GAP;
        }

        // Если сбоку не влезает — прижимаем к противоположному краю экрана
        if (x + POPUP_WIDTH + POPUP_MARGIN > screen.width) {
            x = screen.width - POPUP_WIDTH - POPUP_MARGIN;
        }
        if (x < POPUP_MARGIN) {
            x = POPUP_MARGIN;
        }

        // Вертикаль: выравниваем верх попапа по верху сообщения
        let y = anchor.y;

        // Если попап не влезает снизу — поднимаем вверх
        if (y + h > screen.height - POPUP_MARGIN) {
            y = screen.height - h - POPUP_MARGIN;
        }
        // И не даём уехать за верх
        if (y < POPUP_MARGIN) {
            y = POPUP_MARGIN;
        }

        return { left: x, top: y };
    }, [anchor, message.is_my, popupHeight]);

    if (!visible) return null;

    const handleSelectReaction = (emoji: string) => {
        onSendReaction(emoji);
        setShowEmojiPicker(false);
    };

    const handleCopy = () => {
        onCopy();
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
    };

    if (showEmojiPicker) {
        return (
            <CompactEmojiPicker
                visible={showEmojiPicker}
                position={{ x: left, y: top }}
                onSelect={handleSelectReaction}
                onClose={() => setShowEmojiPicker(false)}
            />
        );
    }

    const messageReactions = reactionsInChat.get(message.id) || [];
    const visibleReactions = isExpanded
        ? messageReactions
        : messageReactions.slice(0, 3);

    return (
        <View style={styles.overlay} pointerEvents="box-none">
            {/* Подложка: ловит клик мимо попапа и закрывает его */}
            <Pressable style={styles.backdrop} onPress={onClose} />

            {/* Контейнер: три парящих блока, сам клики не ловит */}
            <Animated.View
                style={[
                    styles.popupContainer,
                    {
                        left,
                        top,
                        width: POPUP_WIDTH,
                        opacity,
                        transform: [{ scale }],
                    },
                ]}
                pointerEvents="box-none"
                onLayout={(e) => {
                    const h = e.nativeEvent.layout.height;
                    if (h > 0 && Math.abs(h - popupHeight) > 4) setPopupHeight(h);
                }}
            >
                {/* Блок 1: быстрые реакции (скролл) + кнопка + справа */}
                <View
                    style={[styles.floatingBlock, styles.reactionsBlock]}
                    onStartShouldSetResponder={() => true}
                    onResponderTerminationRequest={() => false}
                    // @ts-ignore web
                    onClick={(e: any) => e.stopPropagation()}
                >
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.reactionsScroll}
                        style={styles.reactionsScrollView}
                    >
                        {QUICK_REACTIONS.map((emoji) => (
                            <TouchableOpacity
                                key={emoji}
                                onPress={() => handleSelectReaction(emoji)}
                                style={styles.reactionButton}
                                activeOpacity={0.6}
                            >
                                <Text style={styles.reactionEmoji}>{emoji}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    {/* Кнопка + статична, справа от скролла */}
                    <View style={styles.plusDivider} />
                    <TouchableOpacity
                        onPress={() => setShowEmojiPicker(true)}
                        style={[styles.reactionButton, styles.moreReactionsButton]}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="add" size={20} color="#8aa0b3" />
                    </TouchableOpacity>
                </View>

                {/* Блок 2: список реакций / просмотров */}
                <View
                    style={[styles.floatingBlock, styles.sectionBlock]}
                    onStartShouldSetResponder={() => true}
                    onResponderTerminationRequest={() => false}
                    // @ts-ignore web
                    onClick={(e: any) => e.stopPropagation()}
                >
                    {messageReactions.length === 0 ? (
                        <View style={styles.emptyState}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="eye-off-outline" size={18} color="#8a96a3" />
                            </View>
                            <Text style={styles.emptyStateText}>
                                This message has not yet been viewed.
                            </Text>
                        </View>
                    ) : (
                        <>
                            {visibleReactions.map((reaction: Reaction, index: number) => {
                                const user = usersInChat.get(reaction.UserID);
                                const avatarUri =
                                    user?.avatar && user.avatar.length > 0
                                        ? user.avatar[0]
                                        : 'https://via.placeholder.com/40/24303f/FFFFFF?text=?';
                                const name =
                                    type === 'personal_chat'
                                        ? (user as PersonalChat)?.name
                                        : type === 'channel'
                                        ? (user as ChannelMember)?.nickname
                                        : (user as GroupMember)?.name;

                                return (
                                    <View
                                        key={`${reaction.UserID}-${index}`}
                                        style={styles.userRow}
                                    >
                                        <Image source={{ uri: avatarUri }} style={styles.avatar} />
                                        <View style={styles.userInfo}>
                                            <Text style={styles.userName} numberOfLines={1}>
                                                {name || 'Загрузка...'}
                                            </Text>
                                            <View style={styles.reactionDetail}>
                                                <Text style={styles.userReactionText}>
                                                    {reaction.Reaction}
                                                </Text>
                                                <Text style={styles.userReactionTime}>
                                                    • {formatMessageTime(reaction.SendedAt)}
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                );
                            })}

                            {messageReactions.length > 3 && (
                                <TouchableOpacity
                                    style={styles.expandButton}
                                    onPress={() => setIsExpanded((v) => !v)}
                                    activeOpacity={0.7}
                                >
                                    <Text style={styles.expandButtonText}>
                                        {isExpanded
                                            ? 'Collapse'
                                            : `Show more (${messageReactions.length - 3})`}
                                    </Text>
                                    <Ionicons
                                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                                        size={14}
                                        color="#5288c1"
                                    />
                                </TouchableOpacity>
                            )}
                        </>
                    )}
                </View>

                {/* Блок 3: действия */}
                <View
                    style={[styles.floatingBlock, styles.actionsBlock]}
                    onStartShouldSetResponder={() => true}
                    onResponderTerminationRequest={() => false}
                    // @ts-ignore web
                    onClick={(e: any) => e.stopPropagation()}
                >
                    <ActionRow
                        icon={copied ? 'checkmark-outline' : 'copy-outline'}
                        label={copied ? 'Copied' : 'Copy'}
                        onPress={handleCopy}
                        tint={copied ? '#4cd964' : '#d6dde3'}
                    />
                    {message?.is_my && (
                        <ActionRow
                            icon="create-outline"
                            label="Edit"
                            onPress={onEdit}
                            tint="#d6dde3"
                        />
                    )}
                    <ActionRow
                        icon="trash-outline"
                        label="Delete"
                        onPress={onDelete}
                        tint="#ff453a"
                        danger
                    />
                </View>
            </Animated.View>
        </View>
    );
};

const ActionRow: React.FC<{
    icon: any;
    label: string;
    onPress: () => void;
    tint: string;
    danger?: boolean;
}> = ({ icon, label, onPress, tint }) => (
    <TouchableOpacity
        onPress={onPress}
        style={styles.actionButton}
        activeOpacity={0.65}
        android_ripple={{ color: 'rgba(255,255,255,0.06)' }}
    >
        <Ionicons name={icon} size={18} color={tint} />
        <Text style={[styles.actionText, { color: tint }]}>{label}</Text>
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'transparent',
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    popupContainer: {
        position: 'absolute',
    },

    floatingBlock: {
        backgroundColor: '#1b2733',
        borderRadius: 14,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: 'rgba(255,255,255,0.08)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 14,
        elevation: 10,
    },

    // Блок 1
    reactionsBlock: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 4,
        paddingLeft: 4,
        paddingRight: 6,
        marginBottom: SECTION_GAP,
    },
    reactionsScrollView: {
        flex: 1,
    },
    reactionsScroll: {
        gap: 2,
        alignItems: 'center',
    },
    reactionButton: {
        width: 36,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 18,
    },
    reactionEmoji: {
        fontSize: 20,
    },
    plusDivider: {
        width: StyleSheet.hairlineWidth,
        height: 22,
        backgroundColor: 'rgba(255,255,255,0.12)',
        marginHorizontal: 4,
    },
    moreReactionsButton: {
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        borderStyle: 'dashed',
    },

    // Блок 2
    sectionBlock: {
        paddingVertical: 6,
        paddingHorizontal: 8,
        marginBottom: SECTION_GAP,
    },
    userRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 6,
        paddingHorizontal: 6,
        borderRadius: 10,
    },
    avatar: {
        width: 30,
        height: 30,
        borderRadius: 15,
        marginRight: 10,
        backgroundColor: '#24303f',
    },
    userInfo: {
        flex: 1,
    },
    userName: {
        color: '#f1f4f7',
        fontSize: 13.5,
        fontWeight: '600',
        letterSpacing: 0.1,
    },
    reactionDetail: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 1,
    },
    userReactionText: {
        color: '#b7c2cc',
        fontSize: 12,
    },
    userReactionTime: {
        color: '#6f7d8c',
        fontSize: 10.5,
        marginLeft: 4,
    },

    emptyState: {
        alignItems: 'center',
        paddingVertical: 16,
        paddingHorizontal: 10,
    },
    iconCircle: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.05)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    emptyStateText: {
        color: '#8a96a3',
        fontSize: 12.5,
        textAlign: 'center',
        lineHeight: 17,
    },

    expandButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingVertical: 8,
        marginTop: 2,
    },
    expandButtonText: {
        color: '#5288c1',
        fontSize: 12.5,
        fontWeight: '600',
    },

    // Блок 3
    actionsBlock: {
        paddingVertical: 4,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingVertical: 11,
        paddingHorizontal: 16,
    },
    actionText: {
        fontSize: 14.5,
        fontWeight: '500',
        letterSpacing: 0.1,
    },
});
