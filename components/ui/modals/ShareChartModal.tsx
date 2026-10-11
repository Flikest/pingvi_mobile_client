import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { GetStartMyChats } from '../../../api/chats';
import { StartСommunitiesData } from '../../../dto/chats';
import { mockCommunitiesData } from '../communities/mockData';

/**
 * ShareChartModal - selects chats to share a coin chart from coin-page.
 *
 * The chat list is fetched from the backend (GET chats/me) on each modal
 * open. If the backend is unavailable - the mock list is used (as in
 * app/index.tsx).
 */

interface ShareChartModalProps {
    visible: boolean;
    /** Chart subtitle, e.g. "BTC/USDT • 1d". */
    chartLabel?: string;
    /** Called on the "Send" button with the selected chat ids. */
    onConfirm: (chatIds: string[]) => void;
    onClose: () => void;
}

type ChatType = StartСommunitiesData['type'];

const TYPE_LABELS: Record<ChatType, string> = {
    personal_chat: 'Personal chat',
    group: 'Group',
    channel: 'Channel',
};

/**
 * Chat fields as received: backend and mocks use different field names
 * (name/username, avatar/avatar_links, icon_url/iconURL), so we read them
 * defensively without tying to a single DTO version.
 */
type ChatFields = Record<string, unknown>;

const asChatFields = (item: StartСommunitiesData): ChatFields =>
    (item.communities ?? {}) as ChatFields;

const getStringField = (source: ChatFields, ...keys: string[]): string => {
    for (const key of keys) {
        const value = source[key];
        if (typeof value === 'string' && value.length > 0) return value;
    }
    return '';
};

const getStringArrayField = (source: ChatFields, ...keys: string[]): string[] => {
    for (const key of keys) {
        const value = source[key];
        if (Array.isArray(value)) {
            const list = value.filter((entry): entry is string => typeof entry === 'string');
            if (list.length > 0) return list;
        }
    }
    return [];
};

/** Chat id - the same as used by app/index.tsx when opening a chat. */
const getChatId = (item: StartСommunitiesData): string =>
    String(item.communities.id || '');

const getChatName = (item: StartСommunitiesData): string =>
    getStringField(asChatFields(item), 'name', 'username', 'title');

/** HTTP avatar url, or null - in that case we render a letter placeholder. */
const getChatAvatar = (item: StartСommunitiesData): string | null => {
    const fields = asChatFields(item);
    const candidates =
        item.type === 'personal_chat'
            ? getStringArrayField(fields, 'avatar', 'avatar_links')
            : item.type === 'group'
                ? getStringArrayField(fields, 'avatar_links', 'avatar')
                : [getStringField(fields, 'icon_url', 'iconURL')];

    return candidates.find((uri) => uri.startsWith('http')) ?? null;
};

export function ShareChartModal({ visible, chartLabel, onConfirm, onClose }: ShareChartModalProps) {
    const [chats, setChats] = useState<StartСommunitiesData[]>([]);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState<ChatType | 'all'>('all');
    const [isLoading, setIsLoading] = useState(false);

    // The chat list is fetched from the backend on each modal open.
    // If the backend is unavailable - the mock list is used (as in app/index.tsx).
    useEffect(() => {
        if (!visible) return;

        setChats([]);
        setSelectedIds([]);
        setSearchQuery('');
        setIsLoading(false);

        let cancelled = false;

        const loadChats = async () => {
            setIsLoading(true);
            try {
                const response = await GetStartMyChats();
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                const json = await response.json();
                // The response format: either an array or { chats: [...] }
                const list: StartСommunitiesData[] | null = Array.isArray(json)
                    ? (json as StartСommunitiesData[])
                    : json && Array.isArray((json as { chats?: unknown }).chats)
                        ? ((json as { chats: unknown[] }).chats as StartСommunitiesData[])
                        : null;

                if (!list || list.length === 0) {
                    throw new Error('Empty chat list');
                }

                if (!cancelled) {
                    setChats(list as StartСommunitiesData[]);
                }
            } catch (error) {
                // Backend unavailable - do not block sending, use the mock list
                console.warn('ShareChartModal: chats/me unavailable, using mock list', error);
                if (!cancelled) {
                    setChats(mockCommunitiesData);
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        };

        loadChats();

        return () => {
            cancelled = true;
        };
    }, [visible]);

    const filteredChats = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        let result = chats;

        if (filterType !== 'all') {
            result = result.filter((chat) => chat.type === filterType);
        }

        if (!query) return result;

        return result.filter((chat) => getChatName(chat).toLowerCase().includes(query));
    }, [chats, searchQuery, filterType]);

    const toggleChat = useCallback((chatId: string) => {
        setSelectedIds((prev) =>
            prev.includes(chatId) ? prev.filter((id) => id !== chatId) : [...prev, chatId]
        );
    }, []);

    /** "Select all" for the current search results / "Deselect all". */
    const toggleAllFiltered = useCallback(() => {
        const filteredIds = filteredChats
            .map(getChatId)
            .filter((id) => id.length > 0);

        setSelectedIds((prev) => {
            const allSelected =
                filteredIds.length > 0 && filteredIds.every((id) => prev.includes(id));
            if (allSelected) {
                return prev.filter((id) => !filteredIds.includes(id));
            }
            return Array.from(new Set([...prev, ...filteredIds]));
        });
    }, [filteredChats]);

    const allFilteredSelected =
        filteredChats.length > 0 &&
        filteredChats.every((chat) => selectedIds.includes(getChatId(chat)));

    const handleConfirm = useCallback(() => {
        if (selectedIds.length === 0) return;
        onConfirm(selectedIds);
    }, [onConfirm, selectedIds]);

    const renderChat = ({ item }: { item: StartСommunitiesData }) => {
        const chatId = getChatId(item);
        const name = getChatName(item);
        if (!chatId || !name) return null;

        const isSelected = selectedIds.includes(chatId);
        const avatarUri = getChatAvatar(item);

        return (
            <TouchableOpacity
                style={[styles.chatRow, isSelected && styles.chatRowSelected]}
                onPress={() => toggleChat(chatId)}
                activeOpacity={0.7}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSelected }}
            >
                {avatarUri ? (
                    <Image source={{ uri: avatarUri }} style={styles.avatar} />
                ) : (
                    <View style={[styles.avatar, styles.avatarPlaceholder]}>
                        <Text style={styles.avatarPlaceholderText}>
                            {name.charAt(0).toUpperCase()}
                        </Text>
                    </View>
                )}

                <View style={styles.chatInfo}>
                    <Text style={styles.chatName} numberOfLines={1}>{name}</Text>
                    <Text style={styles.chatType}>{TYPE_LABELS[item.type]}</Text>
                </View>

                <Ionicons
                    name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                    size={24}
                    color={isSelected ? '#2962ff' : '#474f66'}
                />
            </TouchableOpacity>
        );
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            {/* Background: tap outside the card - close the modal */}
            <Pressable style={styles.backdrop} onPress={onClose}>
                {/* Card: intercepts taps so the modal does not close */}
                <Pressable style={styles.card} onPress={() => {}}>
                    <View style={styles.headerRow}>
                        <View style={styles.headerTexts}>
                            <Text style={styles.title}>Send Chart</Text>
                        </View>

                        <TouchableOpacity
                            style={styles.selectAllButton}
                            onPress={toggleAllFiltered}
                            disabled={filteredChats.length === 0}
                            hitSlop={6}
                        >
                            <Text
                                style={[
                                    styles.selectAllText,
                                    allFilteredSelected && styles.selectAllTextActive,
                                ]}
                            >
                                {allFilteredSelected ? 'Deselect' : 'Select all'}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {filterType !== 'all' && (
                        <View style={styles.filterChip}>
                            <Text style={styles.filterChipText}>{TYPE_LABELS[filterType]}</Text>
                            <TouchableOpacity onPress={() => setFilterType('all')}>
                                <Ionicons name="close-circle" size={16} color="#474f66" />
                            </TouchableOpacity>
                        </View>
                    )}

                    <View style={styles.searchContainer}>
                        <Ionicons name="search-outline" size={16} color="#9096a6" />
                        <TextInput
                            style={styles.searchInput}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            placeholder="Search chat"
                            placeholderTextColor="#474f66"
                            autoCorrect={false}
                        />
                        {searchQuery.length > 0 && (
                            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={6}>
                                <Ionicons name="close-circle" size={16} color="#474f66" />
                            </TouchableOpacity>
                        )}
                    </View>

                    <View style={styles.listWrapper}>
                        {isLoading ? (
                            <View style={styles.stateContainer}>
                                <ActivityIndicator size="small" color="#2962ff" />
                                <Text style={styles.stateText}>Loading chats...</Text>
                            </View>
                        ) : filteredChats.length === 0 ? (
                            <View style={styles.stateContainer}>
                                <Ionicons name="chatbubbles-outline" size={28} color="#474f66" />
                                <Text style={styles.stateText}>No chats found</Text>
                            </View>
                        ) : (
                            <FlatList
                                style={styles.list}
                                data={filteredChats}
                                keyExtractor={(item, index) => `${getChatId(item)}_${index}`}
                                renderItem={renderChat}
                                keyboardShouldPersistTaps="handled"
                                showsVerticalScrollIndicator={false}
                                initialNumToRender={10}
                            />
                        )}
                    </View>

                    <View style={styles.buttonsRow}>
                        <Pressable
                            style={({ pressed }) => [
                                styles.button,
                                styles.cancelButton,
                                pressed && styles.buttonPressed,
                            ]}
                            onPress={onClose}
                        >
                            <Text style={[styles.buttonText, styles.cancelButtonText]}>Cancel</Text>
                        </Pressable>

                        <Pressable
                            style={({ pressed }) => [
                                styles.button,
                                styles.confirmButton,
                                selectedIds.length === 0 && styles.confirmButtonDisabled,
                                pressed && styles.buttonPressed,
                            ]}
                            onPress={handleConfirm}
                            disabled={selectedIds.length === 0}
                        >
                            <Text style={styles.buttonText}>
                                Send{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
                            </Text>
                        </Pressable>
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },

    card: {
        width: '100%',
        maxWidth: 420,
        backgroundColor: '#14181f',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        padding: 16,
        gap: 12,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 12,
    },

    headerRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 12,
    },

    headerTexts: {
        flex: 1,
        gap: 2,
    },

    title: {
        fontFamily: 'MyCustomFont',
        fontSize: 17,
        fontWeight: '600',
        color: '#ffffff',
    },

    subtitle: {
        fontFamily: 'MyCustomFont',
        fontSize: 13,
        color: '#9096a6',
    },

    filterChip: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(255, 255, 255, 0.06)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.12)',
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 6,
        marginTop: 10,
    },

    filterChipText: {
        fontFamily: 'MyCustomFont',
        fontSize: 12,
        color: '#9096a6',
    },

    selectAllButton: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        backgroundColor: '#1e252f',
    },

    selectAllText: {
        fontFamily: 'MyCustomFont',
        fontSize: 13,
        color: '#9096a6',
    },

    selectAllTextActive: {
        color: '#2962ff',
    },

    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#0a0c10',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#2a323d',
        paddingHorizontal: 10,
        height: 38,
    },

    searchInput: {
        flex: 1,
        color: '#ffffff',
        fontFamily: 'MyCustomFont',
        fontSize: 14,
        paddingVertical: 0,
    },

    listWrapper: {
        height: 320,
    },

    stateContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
    },

    stateText: {
        fontFamily: 'MyCustomFont',
        fontSize: 13,
        color: '#9096a6',
    },

    list: {
        flex: 1,
    },

    chatRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 8,
        paddingHorizontal: 8,
        borderRadius: 10,
    },

    chatRowSelected: {
        backgroundColor: 'rgba(41, 98, 255, 0.12)',
    },

    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#1e252f',
    },

    avatarPlaceholder: {
        alignItems: 'center',
        justifyContent: 'center',
    },

    avatarPlaceholderText: {
        fontFamily: 'MyCustomFont',
        fontSize: 16,
        color: '#e1e8f0',
    },

    chatInfo: {
        flex: 1,
        gap: 2,
    },

    chatName: {
        fontFamily: 'MyCustomFont',
        fontSize: 14,
        color: '#ffffff',
    },

    chatType: {
        fontFamily: 'MyCustomFont',
        fontSize: 11,
        color: '#474f66',
    },

    buttonsRow: {
        flexDirection: 'row',
        gap: 12,
    },

    button: {
        flex: 1,
        paddingVertical: 11,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },

    buttonPressed: {
        opacity: 0.7,
    },

    cancelButton: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
    },

    cancelButtonText: {
        color: '#ffffff',
    },

    confirmButton: {
        backgroundColor: '#2962ff',
    },

    confirmButtonDisabled: {
        backgroundColor: '#1e252f',
    },

    buttonText: {
        fontFamily: 'MyCustomFont',
        fontSize: 14,
        fontWeight: '600',
        color: '#ffffff',
        letterSpacing: 0.3,
    },
});
