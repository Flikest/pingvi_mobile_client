// MessageActionPopup.tsx
import { Message, Reaction } from "@/dto/messenger";
import { formatMessageTime } from "@/shared/timeFormat";
import { useReactionsInChat } from "@/store/useReactions";
import { useUsersInChat } from "@/store/useUsersInChat";
import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface MessageInfoPopupProps {
    visible: boolean;
    message: Message;
    position: { x: number; y: number };
    onClose: () => void;
    onSendReaction: (emoji: string) => void;
    onCopy: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

export const MessageInfoPopup: React.FC<MessageInfoPopupProps> = ({
    visible,
    message,
    position,
    onClose,
    onSendReaction,
    onCopy,
    onEdit,
    onDelete,
}) => {
    const usersInChat = useUsersInChat((state) => state.usersInChat);
    const rectionsInChat = useReactionsInChat((state) => state.reactions);
    
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
        if (!visible) {
            setIsExpanded(false);
        }
    }, [visible, message?.id]);

    if (!visible) return null;

    // TODO заменить на запрос к manifest: http://localhost:9000/standart/manifest.json
    const reactions = ['❤️', '👍', '😂', '😮', '😢', '🔥'];

    return (
        <View style={[styles.popupContainer, { left: position.x, top: position.y }]}>
            <View style={styles.popup}>
                <View style={styles.triangle} />
                
                <View style={styles.reactionsBlock}>
                    <View style={styles.reactionsRow}>
                        {reactions.map((emoji) => (
                            <TouchableOpacity
                                key={emoji}
                                onPress={() => onSendReaction(emoji)}
                                style={styles.reactionButton}
                            >
                                <Text style={styles.reactionEmoji}>{emoji}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                <View style={{ height: 5 }} />

                <View style={styles.sendedReactionBlock}>
                    {(() => {
                        const messageReactions = rectionsInChat.get(message.id) || [];

                        if (messageReactions.length === 0) {
                            return (
                                <View style={styles.emptyStateContainer}>
                                    <View style={styles.iconCircle}>
                                        <Ionicons name="eye-off-outline" size={20} color="#707579" />
                                    </View>
                                    <Text style={styles.emptyStateText}>
                                        This message has not yet been viewed.
                                    </Text>
                                </View>
                            );
                        }

                        const displayedReactions = isExpanded 
                            ? messageReactions 
                            : messageReactions.slice(0, 5);

                        return (
                            <View>
                                {displayedReactions.map((reaction: Reaction, index: number) => {
                                    const user = usersInChat.get(reaction.UserID);
                                    const avatarUri = user?.avatar && user.avatar
                                        ? user.avatar[0]
                                        : 'https://placeholder.com';

                                    return (
                                        <View key={index} style={styles.userReactionRow}>
                                            <Image source={{ uri: avatarUri }} style={styles.avatar} />
                                            <View style={styles.userReactionInfo}>
                                                <Text style={styles.userName}>
                                                    {user?.name || "Загрузка..."}
                                                </Text>
                                                <Text style={styles.userReactionText}>left a reaction: {reaction.Reaction}</Text>
                                                <Text style={styles.userReactionTime}>{formatMessageTime(reaction.SendedAt)}</Text>
                                            </View>
                                        </View>
                                    );
                                })}

                                {messageReactions.length > 5 && (
                                    <TouchableOpacity 
                                        style={styles.expandButton} 
                                        onPress={() => setIsExpanded(!isExpanded)}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.expandButtonText}>
                                            {isExpanded ? "Collapse" : `Show more (${messageReactions.length - 5})`}
                                        </Text>
                                        <Ionicons 
                                            name={isExpanded ? "chevron-up" : "chevron-down"} 
                                            size={16} 
                                            color="#5288c1" 
                        />
                                    </TouchableOpacity>
                                )}
                            </View>
                        );
                    })()}
                </View>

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

                <TouchableOpacity 
                    onPress={() => console.log("пользователь хочет расширить окно!")}
                    style={styles.moreButton}
                >
                    <Ionicons name="add-circle-outline" size={24} color="#707579" />
                </TouchableOpacity>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    popupContainer: {
        position: 'absolute',
        zIndex: 999,
        elevation: 999,
    },
    popup: {
        borderRadius: 14,
        padding: 0,
        minWidth: 250,
        maxWidth: 260,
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
    sendedReactionBlock: {
        backgroundColor: '#17212b',
        borderRadius: 14,
        paddingVertical: 4,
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
        paddingVertical: 8,
    },
    avatar: {
        width: 34,
        height: 34,
        borderRadius: 17,
        marginRight: 12,
        backgroundColor: '#24303f',
    },
    userReactionInfo: {
        flex: 1,
    },
    userName: {
        color: '#f5f5f5',
        fontSize: 14,
        fontWeight: '600',
    },
    userReactionText: {
        color: '#b0b5bb',
        fontSize: 12,
        marginTop: 2,
    },
    userReactionTime: {
        color: '#707579',
        fontSize: 11,
        marginTop: 2,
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
        paddingVertical: 10,
        marginTop: 4,
        borderTopWidth: StyleSheet.hairlineWidth,borderTopColor: '#24303f',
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
    },actionButtonBorder: {
        borderTopWidth: StyleSheet.hairlineWidth,borderTopColor: '#24303f',
    },
    actionText: {
        color: '#f5f5f5',
        fontSize: 15,
        fontWeight: '400',
    },
    deleteText: {
        color: '#ff453a',
    },
    moreButton: {
        position: 'absolute',
        right: -44,
        top: 2,
        width: 36,
        height: 36,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 18,
        backgroundColor: '#17212b',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
        elevation: 3,
    },
});

