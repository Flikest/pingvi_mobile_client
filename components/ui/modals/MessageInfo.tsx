import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef, useState } from 'react';
import {
    Dimensions,
    FlatList,
    Image,
    Modal,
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

// Категории эмодзи (как в Telegram)
const REACTION_CATEGORIES = [
    { id: 'popular', name: '🔥', emojis: ['❤️', '👍', '😂', '😮', '😢', '🔥', '🎉', '💯'] },
    { id: 'smileys', name: '😊', emojis: ['😊', '😍', '🥰', '😘', '🥹', '😇', '🤗', '🫶', '🤭', '😺', '🐱'] },
    { id: 'gestures', name: '👋', emojis: ['👍', '👎', '👏', '🙌', '🤝', '🙏', '💪', '👀', '🫡'] },
    { id: 'animals', name: '🐶', emojis: ['🐶', '🐱', '🐺', '🦊', '🐨', '🐼', '🐸', '🐵', '🦄', '🐉'] },
    { id: 'hearts', name: '❤️', emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '💕', '💗', '💖'] },
    { id: 'objects', name: '🎁', emojis: ['🎁', '🎂', '🎈', '🎉', '✨', '🌟', '⭐', '🌈', '⚡', '🔥'] },
    { id: 'symbols', name: '💯', emojis: ['💯', '✅', '❌', '⭕', '❗', '❓', '💢', '💥', '💫', '🌀'] },
    { id: 'nature', name: '🌸', emojis: ['🌸', '🌺', '🌻', '🌹', '🌷', '🌿', '🍀', '🌲', '🌳', '🌴'] },
];

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Компонент для выбора всех реакций - открывается на месте родителя
const AllReactionsPicker: React.FC<{
    visible: boolean;
    position: { x: number; y: number };
    onSelect: (emoji: string) => void;
    onClose: () => void;
}> = ({ visible, position, onSelect, onClose }) => {
    const [selectedCategory, setSelectedCategory] = useState('popular');
    const flatListRef = useRef<FlatList>(null);

    if (!visible) return null;

    // Получаем эмодзи для выбранной категории
    const currentCategory = REACTION_CATEGORIES.find(cat => cat.id === selectedCategory);
    const currentEmojis = currentCategory?.emojis || REACTION_CATEGORIES[0].emojis;

    const handleCategorySelect = (categoryId: string) => {
        setSelectedCategory(categoryId);
        // Прокручиваем к началу списка при смене категории
        flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    };

    const renderEmojiItem = ({ item }: { item: string }) => (
        <TouchableOpacity
            onPress={() => {
                onSelect(item);
                onClose();
            }}
            style={styles.pickerEmojiButton}
            activeOpacity={0.7}
        >
            <Text style={styles.pickerEmoji}>{item}</Text>
        </TouchableOpacity>
    );

    const renderCategoryItem = ({ item }: { item: typeof REACTION_CATEGORIES[0] }) => (
        <TouchableOpacity
            onPress={() => handleCategorySelect(item.id)}
            style={[
                styles.categoryButton,
                selectedCategory === item.id && styles.categoryButtonActive
            ]}
        >
            <Text style={[
                styles.categoryEmoji,
                selectedCategory === item.id && styles.categoryEmojiActive
            ]}>
                {item.name}
            </Text>
        </TouchableOpacity>
    );

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="fade"
            onRequestClose={onClose}
        >
            <TouchableWithoutFeedback onPress={onClose}>
                <View style={styles.modalOverlay}>
                    <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
                        <View style={[
                            styles.pickerContainer,
                            { 
                                position: 'absolute',
                                left: position.x,
                                top: position.y,
                            }
                        ]}>
                            {/* Категории эмодзи (ленточка как в Telegram) */}
                            <View style={styles.categoriesContainer}>
                                <FlatList
                                    data={REACTION_CATEGORIES}
                                    renderItem={renderCategoryItem}
                                    keyExtractor={(item) => item.id}
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={styles.categoriesList}
                                />
                            </View>

                            {/* Эмодзи для выбранной категории */}
                            <FlatList
                                ref={flatListRef}
                                data={currentEmojis}
                                renderItem={renderEmojiItem}
                                keyExtractor={(item) => item}
                                numColumns={6}
                                contentContainerStyle={styles.emojisGrid}
                                showsVerticalScrollIndicator={true}
                                indicatorStyle="white"
                            />
                        </View>
                    </TouchableWithoutFeedback>
                </View>
            </TouchableWithoutFeedback>
        </Modal>
    );
};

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
    const reactionsInChat = useReactionsInChat((state) => state.reactions);
    
    const [isExpanded, setIsExpanded] = useState(false);
    const [showAllReactions, setShowAllReactions] = useState(false);

    useEffect(() => {
        if (!visible) {
            setIsExpanded(false);
            setShowAllReactions(false);
        }
    }, [visible, message?.id]);

    if (!visible) return null;

    const quickReactions = ['❤️', '👍', '😂', '😮', '😢', '🔥'];

    const handleSelectReaction = (emoji: string) => {
        onSendReaction(emoji);
        setShowAllReactions(false);
    };

    // Если открыт пикер всех реакций - скрываем основной попап
    if (showAllReactions) {
        return (
            <AllReactionsPicker
                visible={showAllReactions}
                position={position}
                onSelect={handleSelectReaction}
                onClose={() => setShowAllReactions(false)}
            />
        );
    }

    return (
        <View style={[styles.popupContainer, { left: position.x, top: position.y }]}>
            <View style={styles.popup}>
                <View style={styles.triangle} />
                
                {/* Блок с быстрыми реакциями */}
                <View style={styles.reactionsBlock}>
                    <View style={styles.reactionsRow}>
                        {quickReactions.map((emoji) => (
                            <TouchableOpacity
                                key={emoji}
                                onPress={() => handleSelectReaction(emoji)}
                                style={styles.reactionButton}
                            >
                                <Text style={styles.reactionEmoji}>{emoji}</Text>
                            </TouchableOpacity>
                        ))}
                        {/* Кнопка для открытия всех реакций */}
                        <TouchableOpacity
                            onPress={() => setShowAllReactions(true)}
                            style={[styles.reactionButton, styles.moreReactionsButton]}
                        >
                            <Ionicons name="add" size={22} color="#707579" />
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={{ height: 5 }} />

                {/* Блок с уже поставленными реакциями */}
                <View style={styles.sendedReactionBlock}>
                    {(() => {
                        const messageReactions = reactionsInChat.get(message.id) || [];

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
                                    const avatarUri = user?.avatar && user.avatar.length > 0
                                        ? user.avatar[0]
                                        : 'https://via.placeholder.com/40/24303f/FFFFFF?text=?';

                                    return (
                                        <View key={index} style={styles.userReactionRow}>
                                            <Image source={{ uri: avatarUri }} style={styles.avatar} />
                                            <View style={styles.userReactionInfo}>
                                                <Text style={styles.userName} numberOfLines={1}>
                                                    {user?.name || "Загрузка..."}
                                                </Text>
                                                <View style={styles.reactionDetail}>
                                                    <Text style={styles.userReactionText}>{reaction.Reaction}</Text>
                                                    <Text style={styles.userReactionTime}>• {formatMessageTime(reaction.SendedAt)}</Text>
                                                </View>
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

                {/* Блок с действиями */}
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
        position: 'relative',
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
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
    },
    pickerContainer: {
        backgroundColor: '#17212b',
        borderRadius: 14,
        width: 280,
        maxHeight: SCREEN_HEIGHT * 0.5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.5,
        shadowRadius: 12,
        elevation: 10,
        overflow: 'hidden',
    },
    categoriesContainer: {
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#24303f',
        paddingVertical: 4,
    },
    categoriesList: {
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    categoryButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        marginHorizontal: 2,
        borderRadius: 12,
        backgroundColor: 'transparent',
    },
    categoryButtonActive: {
        backgroundColor: '#24303f',
    },
    categoryEmoji: {
        fontSize: 20,
        opacity: 0.5,
    },
    categoryEmojiActive: {
        opacity: 1,
    },
    emojisGrid: {
        paddingVertical: 8,
        paddingHorizontal: 4,
    },
    pickerEmojiButton: {
        width: 42,
        height: 42,
        justifyContent: 'center',
        alignItems: 'center',
        margin: 2,
        borderRadius: 8,
        backgroundColor: 'transparent',
    },
    pickerEmoji: {
        fontSize: 24,
    },
});
