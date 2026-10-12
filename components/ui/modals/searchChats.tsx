import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SearchedChat } from '../../../dto/chats';

/**
 * SearchChatsModal - окно поиска чата, открывается по нажатию на input
 * поиска на главной (CommunitiesList).
 *
 * Пока в поиске пусто - показывается история: последние 5 чатов
 * (передаются через recentChats).
 * Как только пользователь начал писать и перестал (debounce) - подгружаются
 * чаты с сервера (заглушка searchChats).
 *
 * TODO: когда бэкенд будет готов, заменить заглушку searchChats на реальный
 * вызов к api. Сервер будет возвращать массив вида:
 * [{ type, id, name, avatar, last_seen, unread_count? }]
 */

interface SearchChatsModalProps {
    visible: boolean;
    onClose: () => void;
    /** Последние чаты - показываются в истории, пока поиск пуст. */
    recentChats: SearchedChat[];
    /** Вызывается при выборе чата из истории или результатов поиска. */
    onSelectChat?: (chat: SearchedChat) => void;
}

/** Debounce: сколько ждём, пока пользователь перестанет печатать. */
const SEARCH_DEBOUNCE_MS = 400;

/** Сколько последних чатов показывать в истории. */
const HISTORY_LIMIT = 5;

// TODO: заменить на вызов к api. Сервер будет возвращать массив вида:
// [{ type, id, name, avatar, last_seen, unread_count? }]
const mockSearchChats: SearchedChat[] = [
    {
        type: 'personal_chat',
        id: 'personal_1',
        name: 'Alex Smith',
        avatar: 'https://i.pinimg.com/564x/bc/a6/22/bca6227c346551d9cb63a33ac9297598.jpg',
        last_seen: dayjs().subtract(10, 'minute').toISOString(),
        unread_count: 2,
    },
    {
        type: 'group',
        id: 'group_1',
        name: 'React Native Devs',
        avatar: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQl6sKKgDMxhl6pf2f40lCf05Barkc8jdTFow&s',
        last_seen: dayjs().subtract(1, 'hour').toISOString(),
        unread_count: 15,
    },
    {
        type: 'channel',
        id: 'channel_1',
        name: 'Crypto News',
        avatar: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTeZ6sotuH23oMFpEPNNhywpL1Mi2v4fvS9ZQ&s',
        last_seen: dayjs().subtract(3, 'hour').toISOString(),
    },
    {
        type: 'personal_chat',
        id: 'personal_2',
        name: 'Maria Johnson',
        avatar: null,
        last_seen: dayjs().subtract(1, 'day').toISOString(),
    },
    {
        type: 'group',
        id: 'group_2',
        name: 'Gaming Community',
        avatar: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRyhkaLF7MZtpBppDmKWLjMuYvX39KPPJVGyw&s',
        last_seen: dayjs().subtract(2, 'day').toISOString(),
        unread_count: 1,
    },
    {
        type: 'personal_chat',
        id: 'personal_4',
        name: 'Daniel Cooper',
        avatar: null,
        last_seen: dayjs().subtract(4, 'hour').toISOString(),
        unread_count: 3,
    },
    {
        type: 'channel',
        id: 'channel_2',
        name: 'Stock Market Daily',
        avatar: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS_hkWMCbaE_m72r2zEd7wjFUJWDo7Iuj7-YQ&s',
        last_seen: dayjs().subtract(6, 'hour').toISOString(),
    },
];

/**
 * Заглушка запроса поиска к серверу: фильтрует mock-данные по имени чата
 * и имитирует сетевую задержку.
 */
const searchChats = (query: string): Promise<SearchedChat[]> =>
    new Promise((resolve) => {
        setTimeout(() => {
            const normalized = query.trim().toLowerCase();
            resolve(
                mockSearchChats.filter((chat) =>
                    chat.name.toLowerCase().includes(normalized)
                )
            );
        }, 500);
    });

/** Относительное время последней активности: 12:30 / Monday / 01.01.2026. */
const formatLastSeen = (dateString: string) => {
    const date = dayjs(dateString);
    const now = dayjs();

    if (date.isSame(now, 'day')) {
        return date.format('HH:mm');
    } else if (date.isSame(now, 'week')) {
        return date.format('dddd');
    }
    return date.format('DD.MM.YYYY');
};


export function SearchChatsModal({ visible, onClose, recentChats, onSelectChat }: SearchChatsModalProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [results, setResults] = useState<SearchedChat[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    // Последние 5 чатов для истории, пока поиск пуст
    const recent = useMemo(
        () =>
            [...recentChats]
                .sort((a, b) => dayjs(b.last_seen).valueOf() - dayjs(a.last_seen).valueOf())
                .slice(0, HISTORY_LIMIT),
        [recentChats]
    );

    // Сброс состояния при каждом открытии модалки
    useEffect(() => {
        if (visible) {
            setSearchQuery('');
            setResults([]);
            setIsLoading(false);
        }
    }, [visible]);

    // Debounce: как только пользователь начал писать и перестал - грузим чаты
    useEffect(() => {
        const query = searchQuery.trim();

        if (query.length === 0) {
            setResults([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        const timer = setTimeout(async () => {
            const found = await searchChats(query);
            setResults(found);
            setIsLoading(false);
        }, SEARCH_DEBOUNCE_MS);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    const handleSelectChat = useCallback(
        (chat: SearchedChat) => {
            onSelectChat?.(chat);
            onClose();
        },
        [onSelectChat, onClose]
    );

    const isSearching = searchQuery.trim().length > 0;

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            {/* Фон: тап вне карточки - закрывает модалку */}
            <Pressable style={styles.backdrop} onPress={onClose}>
                {/* Карточка: перехватывает тапы, чтобы модалка не закрывалась */}
                <Pressable style={styles.card} onPress={() => {}}>
                    <View style={styles.searchContainer}>
                        <Ionicons name="search-outline" size={18} color="#9096a6" />
                        <TextInput
                            style={styles.searchInput}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            placeholder="search chats"
                            placeholderTextColor="#474f66"
                            autoCorrect={false}
                            autoFocus
                        />
                        {searchQuery.length > 0 && (
                            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={6}>
                                <Ionicons name="close-circle" size={18} color="#474f66" />
                            </TouchableOpacity>
                        )}
                    </View>


                    <ScrollView
                        style={styles.listWrapper}
                        contentContainerStyle={styles.listContent}
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                    >
                        {isLoading ? (
                            <View style={styles.stateContainer}>
                                <ActivityIndicator size="small" color="#4ecdc4" />
                                <Text style={styles.stateText}>searching...</Text>
                            </View>
                        ) : isSearching ? (
                            results.length === 0 ? (
                                <View style={styles.stateContainer}>
                                    <Text style={styles.stateText}>nothing found</Text>
                                </View>
                            ) : (
                                <View style={styles.group}>
                                    <Text style={styles.groupTitle}>results</Text>
                                    {results.map((chat) => (
                                        <ChatRow key={`${chat.type}-${chat.id}`} chat={chat} onPress={() => handleSelectChat(chat)} />
                                    ))}
                                </View>
                            )
                        ) : (
                            <View style={styles.group}>
                                <Text style={styles.groupTitle}>recent chats</Text>
                                {recent.map((chat) => (
                                    <ChatRow key={`${chat.type}-${chat.id}`} chat={chat} onPress={() => handleSelectChat(chat)} />
                                ))}
                            </View>
                        )}
                    </ScrollView>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

function ChatRow(props: { chat: SearchedChat; onPress: () => void }) {
    const { chat, onPress } = props;

    return (
        <TouchableOpacity style={styles.chatRow} activeOpacity={0.7} onPress={onPress}>
            {chat.avatar ? (
                <Image source={{ uri: chat.avatar }} style={styles.avatar} />
            ) : (
                <View style={styles.avatarPlaceholder}>
                    <Text style={styles.avatarPlaceholderText}>
                        {chat.name.charAt(0).toUpperCase()}
                    </Text>
                </View>
            )}

            <View style={styles.chatInfo}>
                <Text style={styles.chatName} numberOfLines={1}>
                    {chat.name}
                </Text>
                <Text style={styles.chatLastSeen}>{formatLastSeen(chat.last_seen)}</Text>
            </View>

            {chat.unread_count !== undefined && chat.unread_count > 0 && (
                <View style={styles.unreadBadge}>
                    <Text style={styles.unreadBadgeText}>
                        {chat.unread_count > 99 ? '99+' : chat.unread_count}
                    </Text>
                </View>
            )}
        </TouchableOpacity>
    );
}


const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'flex-start',
    },

    card: {
        marginTop: 60,
        marginHorizontal: 12,
        maxHeight: '80%',
        borderRadius: 20,
        backgroundColor: '#14181f',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        paddingBottom: 8,
    },

    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        margin: 12,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 14,
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },

    searchInput: {
        flex: 1,
        marginHorizontal: 8,
        color: '#ffffff',
        fontFamily: 'MyCustomFont',
        fontSize: 14,
        padding: 0,
    },

    listWrapper: {
        paddingHorizontal: 12,
    },

    listContent: {
        paddingBottom: 12,
    },

    stateContainer: {
        alignItems: 'center',
        paddingTop: 40,
        gap: 10,
    },

    stateText: {
        color: '#8b8f9c',
        fontFamily: 'MyCustomFont',
        fontSize: 14,
    },

    group: {
        marginBottom: 8,
    },

    groupTitle: {
        color: '#8b8f9c',
        fontFamily: 'MyCustomFont',
        fontSize: 12,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 8,
        paddingHorizontal: 4,
    },

    chatRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 4,
        borderRadius: 14,
    },

    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        marginRight: 12,
    },

    avatarPlaceholder: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },

    avatarPlaceholderText: {
        color: '#8b8f9c',
        fontFamily: 'MyCustomFont',
        fontSize: 18,
    },

    chatInfo: {
        flex: 1,
    },

    chatName: {
        color: '#ffffff',
        fontFamily: 'MyCustomFont',
        fontSize: 16,
        letterSpacing: 0.3,
    },

    chatLastSeen: {
        color: '#8b8f9c',
        fontFamily: 'MyCustomFont',
        fontSize: 12,
        marginTop: 2,
    },

    unreadBadge: {
        minWidth: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: '#4ecdc4',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 6,
    },

    unreadBadgeText: {
        color: '#0a0c10',
        fontFamily: 'MyCustomFont',
        fontSize: 11,
        fontWeight: '700',
    },
});

