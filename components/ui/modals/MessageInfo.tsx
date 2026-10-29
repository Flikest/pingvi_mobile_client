import { ChannelMember } from '@/dto/channels';
import { GroupMember } from '@/dto/group';
import { PersonalChat } from '@/dto/personalChat';
import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useState } from 'react';
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View
} from 'react-native';
import { Message, Reaction } from '../../../dto/messenger';
import { formatMessageTime } from '../../../shared/timeFormat';
import { useReactionsInChat } from '../../../store/useReactions';
import { useUsersInChat } from '../../../store/useUsersInChat';
import { CompactEmojiPicker } from './CompactEmojiPicker';

interface MessageInfoPopupProps {
    type: "channel" | "group" | "personal_chat";
    visible: boolean;
    message: Message;
    position: { x: number; y: number };
    onClose: () => void;
    onSendReaction: (emoji: string) => void;
    onCopy: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

const QUICK_REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '🔥'];

export const MessageInfoPopup: React.FC<MessageInfoPopupProps> = ({
    type,
    visible,
    message,
    position,
    onClose,
    onSendReaction,
    onCopy,
    onEdit,
    onDelete,
}) => {
    const usersInChat = useUsersInChat((state) => state.membersInChat);
    const reactionsInChat = useReactionsInChat((state) => state.reactions);
    const [isExpanded, setIsExpanded] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);

    useEffect(() => {
        if (!visible) {
            setIsExpanded(false);
            setShowEmojiPicker(false);
        }
    }, [visible]);

    if (!visible) return null;

    const handleSelectReaction = (emoji: string) => {
        onSendReaction(emoji);
        setShowEmojiPicker(false);
    };

    // Если открыт пикер эмодзи
    if (showEmojiPicker) {
        return (
            <CompactEmojiPicker
                visible={showEmojiPicker}
                position={position}
                onSelect={handleSelectReaction}
                onClose={() => setShowEmojiPicker(false)}
            />
        );
    }

    const messageReactions = reactionsInChat.get(message.id) || [];

    return (
        <TouchableWithoutFeedback onPress={onClose}>
            <View style={styles.overlay}>
                <TouchableWithoutFeedback onPress={e => e.stopPropagation()}>
                    <View style={[styles.popup, { left: position.x, top: position.y - 10 }]}>
                        <View style={styles.triangle} />

                        {/* Быстрые реакции */}
                        <View style={styles.reactionsBlock}>
                            <View style={styles.reactionsRow}>
                                {QUICK_REACTIONS.map((emoji) => (
                                    <TouchableOpacity
                                        key={emoji}
                                        onPress={() => handleSelectReaction(emoji)}
                                        style={styles.reactionButton}
                                    >
                                        <Text style={styles.reactionEmoji}>{emoji}</Text>
                                    </TouchableOpacity>
                                ))}
                                <TouchableOpacity
                                    onPress={() => setShowEmojiPicker(true)}
                                    style={[styles.reactionButton, styles.moreReactionsButton]}
                                >
                                    <Ionicons name="add" size={22} color="#707579" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View style={{ height: 5 }} />

                        {/* Список реакций */}
                        <View style={styles.sendedReactionBlock}>
                            {messageReactions.length === 0 ? (
                                <View style={styles.emptyStateContainer}>
                                    <View style={styles.iconCircle}>
                                        <Ionicons name="eye-off-outline" size={20} color="#707579" />
                                    </View>
                                    <Text style={styles.emptyStateText}>
                                        This message has not yet been viewed.
                                    </Text>
                                </View>
                            ) : (
                                <View>
                                    {messageReactions.slice(0, isExpanded ? undefined : 3).map((reaction: Reaction, index: number) => {
                                        const user = usersInChat.get(reaction.UserID);
                                        const avatarUri = user?.avatar && user.avatar.length > 0
                                            ? user.avatar[0]
                                            : 'https://via.placeholder.com/40/24303f/FFFFFF?text=?';

                                        return (
                                            <View key={index} style={styles.userReactionRow}>
                                                <Image source={{ uri: avatarUri }} style={styles.avatar} />
                                                <View style={styles.userReactionInfo}>
                                                    <Text style={styles.userName} numberOfLines={1}>
                                                        {type === "personal_chat" ? (user as PersonalChat).name : type === "channel" ? (user as ChannelMember).nickname : (user as GroupMember).name || "Загрузка..."}
                                                    </Text>
                                                    <View style={styles.reactionDetail}>
                                                        <Text style={styles.userReactionText}>{reaction.Reaction}</Text>
                                                        <Text style={styles.userReactionTime}>• {formatMessageTime(reaction.SendedAt)}</Text>
                                                    </View>
                                                </View>
                                            </View>
                                        );
                                    })}

                                    {messageReactions.length > 3 && (
                                        <TouchableOpacity 
                                            style={styles.expandButton} 
                                            onPress={() => setIsExpanded(!isExpanded)}
                                            activeOpacity={0.7}
                                        >
                                            <Text style={styles.expandButtonText}>
                                                {isExpanded ? "Collapse" : `Show more (${messageReactions.length - 3})`}
                                            </Text>
                                            <Ionicons 
                                                name={isExpanded ? "chevron-up" : "chevron-down"} 
                                                size={16} 
                                                color="#5288c1" 
                                            />
                                        </TouchableOpacity>
                                    )}
                                </View>
                            )}
                        </View>

                        {/* Действия */}
                        <View style={styles.actionsBlock}>
                            <TouchableOpacity onPress={onCopy} style={styles.actionButton}>
                                <Ionicons name="copy-outline" size={20} color="#aaaaaa" />
                                <Text style={styles.actionText}>Copy</Text>
                            </TouchableOpacity>
                            
                            {message?.is_my && (
                                <TouchableOpacity onPress={onEdit} style={[styles.actionButton, styles.actionButtonBorder]}>
                                    <Ionicons name="create-outline" size={20} color="#aaaaaa" />
                                    <Text style={styles.actionText}>Edit</Text>
                                </TouchableOpacity>
                            )}
                            
                            <TouchableOpacity onPress={onDelete} style={[styles.actionButton, styles.actionButtonBorder]}>
                                <Ionicons name="trash-outline" size={20} color="#ff453a" />
                                <Text style={[styles.actionText, styles.deleteText]}>Delete</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </TouchableWithoutFeedback>
            </View>
        </TouchableWithoutFeedback>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.2)',
    },
    popup: {
        position: 'absolute',
        backgroundColor: '#17212b',
        borderRadius: 14,
        padding: 0,
        minWidth: 200,
        maxWidth: 240,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    triangle: {
        position: 'absolute',
        top: -6,
        left: 24,
        width: 0,
        height: 0,
        borderLeftWidth: 6,
        borderRightWidth: 6,
        borderBottomWidth: 6,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: '#17212b',
        zIndex: 1,
    },
    reactionsBlock: {
        backgroundColor: '#17212b',
        borderRadius: 14,
        padding: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
        elevation: 5,
    },
    reactionsRow: {
        flexWrap: "wrap",
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 4,
    },
    reactionButton: {
        width: 36,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 18,
    },
    reactionEmoji: {
        fontSize: 22,
    },
    moreReactionsButton: {
        backgroundColor: '#24303f',
        borderWidth: 1,
        borderColor: '#3a4a5a',
        borderStyle: 'dashed',
    },
    sendedReactionBlock: {
        backgroundColor: '#17212b',
        borderRadius: 14,
        paddingVertical: 2,
        paddingHorizontal: 12,
        marginBottom: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
        elevation: 5,
    },
    userReactionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 4,
    },
    avatar: {
        width: 28,
        height: 28,
        borderRadius: 14,
        marginRight: 10,
        backgroundColor: '#24303f',
    },
    userReactionInfo: {
        flex: 1,
    },
    userName: {
        color: '#f5f5f5',
        fontSize: 13,
        fontWeight: '600',
    },
    reactionDetail: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 1,
    },
    userReactionText: {
        color: '#b0b5bb',
        fontSize: 12,
    },
    userReactionTime: {
        color: '#707579',
        fontSize: 10,
        marginLeft: 4,
    },
    emptyStateContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        paddingHorizontal: 8,
    },
    iconCircle: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: '#24303f',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    emptyStateText: {
        color: '#707579',
        fontSize: 13,
        fontWeight: '400',
        textAlign: 'center',
        lineHeight: 18,
    },
    expandButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 8,
        marginTop: 2,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: '#24303f',
    },
    expandButtonText: {
        color: '#5288c1',
        fontSize: 13,
        fontWeight: '500',
    },
    actionsBlock: {
        backgroundColor: '#17212b',
        borderRadius: 14,
        paddingVertical: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
        elevation: 5,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        paddingVertical: 12,
        paddingHorizontal: 16,
    },
    actionButtonBorder: {
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: '#24303f',
    },
    actionText: {
        color: '#f5f5f5',
        fontSize: 15,
        fontWeight: '400',
    },
    deleteText: {
        color: '#ff453a',
    },
});
