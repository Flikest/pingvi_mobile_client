import Feather from '@expo/vector-icons/Feather';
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
  View,
} from 'react-native';
import { SearchCommunities } from '../../../api/chats'; // поправьте путь до файла с SearchCommunities
import { SearchedChat, StartСommunitiesData } from '../../../dto/chats';

interface SearchChatsModalProps {
  visible: boolean;
  onClose: () => void;
  /** Последние чаты — показываются в истории, пока поиск пуст. */
  recentChats: SearchedChat[];
  /** Вызывается при выборе чата из истории или результатов поиска. */
  onSelectChat?: (chat: SearchedChat) => void;
  /** Отступ сверху, чтобы инпут модалки лёг ровно поверх инпута из CommunitiesList (по умолчанию 8). */
  topOffset?: number;
}

const SEARCH_DEBOUNCE_MS = 400;
const MIN_QUERY_LENGTH = 2;
const HISTORY_LIMIT = 5;

function resolveAvatarUri(rawAvatar: unknown): string | null {
  if (typeof rawAvatar === 'string' && rawAvatar.startsWith('http')) {
    return rawAvatar;
  }
  if (Array.isArray(rawAvatar)) {
    const valid = rawAvatar.find(
      (item): item is string => typeof item === 'string' && item.startsWith('http')
    );
    return valid ?? null;
  }
  return null;
}

function mapServerItemToSearchedChat(
  item: StartСommunitiesData,
  recentMap: Map<string, SearchedChat>
): SearchedChat | null {
  const raw = item.communities as any;
  if (!raw?.id) return null;

  const existing = recentMap.get(raw.id);

  const avatar =
    resolveAvatarUri(raw.avatar) ??
    resolveAvatarUri(raw.avatar_urls) ??
    resolveAvatarUri(existing?.avatar);

  return {
    type: item.type as SearchedChat['type'],
    id: raw.id,
    name: raw.name ?? 'Unknown',
    avatar,
    last_seen: existing?.last_seen ?? '',
    unread_count: existing?.unread_count ?? item.unread_messages ?? 0,
  };
}

const formatSubtitle = (chat: SearchedChat) => {
  if (!chat.last_seen) {
    if (chat.type === 'personal_chat' || (chat.type as string) === 'user') return 'User';
    if (chat.type === 'channel') return 'Channel';
    if (chat.type === 'group') return 'Group';
    return '';
  }

  const date = dayjs(chat.last_seen);
  if (!date.isValid()) return '';

  const now = dayjs();
  if (date.isSame(now, 'day')) {
    return date.format('HH:mm');
  } else if (date.isSame(now, 'week')) {
    return date.format('dddd');
  }
  return date.format('DD.MM.YYYY');
};

export function SearchChatsModal({
  visible,
  onClose,
  recentChats,
  onSelectChat,
  topOffset = 8,
}: SearchChatsModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<SearchedChat[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const recentById = useMemo(() => {
    const map = new Map<string, SearchedChat>();
    for (const chat of recentChats) {
      map.set(chat.id, chat);
    }
    return map;
  }, [recentChats]);

  const recent = useMemo(
    () =>
      [...recentChats]
        .sort((a, b) => dayjs(b.last_seen).valueOf() - dayjs(a.last_seen).valueOf())
        .slice(0, HISTORY_LIMIT),
    [recentChats]
  );

  useEffect(() => {
    if (visible) {
      setSearchQuery('');
      setResults([]);
      setIsLoading(false);
    }
  }, [visible]);

  useEffect(() => {
    const trimmed = searchQuery.trim();

    if (trimmed.length === 0 || trimmed.length < MIN_QUERY_LENGTH) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const serverData = await SearchCommunities(trimmed, controller.signal);
        if (controller.signal.aborted) return;

        const mapped = serverData
          .map((item) => mapServerItemToSearchedChat(item, recentById))
          .filter((item): item is SearchedChat => item !== null);
        setResults(mapped);
      } catch (err: any) {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) {
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, recentById]);

  const handleSelectChat = useCallback(
    (chat: SearchedChat) => {
      onSelectChat?.(chat);
      onClose();
    },
    [onSelectChat, onClose]
  );
  const trimmedQuery = searchQuery.trim();
  const isSearching = trimmedQuery.length > 0;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* Тап мимо карточки в любую пустую область экрана закрывает модалку */}
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.card, { marginTop: topOffset }]} onPress={() => {}}>
          {/* Инпут повторяет геометрию searchInputWrapper из CommunitiesList */}
          <View style={[styles.searchContainer, isSearching && styles.searchContainerActive]}>
            <Feather
              name="search"
              size={18}
              color={isSearching ? '#4ecdc4' : '#6b7280'}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search communities..."
              placeholderTextColor="#6b7280"
              autoCorrect={false}
              autoFocus
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={8}>
                <Feather name="x" size={16} color="#6b7280" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.divider} />

          <ScrollView
            style={styles.listWrapper}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {isLoading ? (
              <View style={styles.stateContainer}>
                <ActivityIndicator size="small" color="#4ecdc4" />
                <Text style={styles.stateText}>Searching...</Text>
              </View>
            ) : isSearching ? (
              trimmedQuery.length < MIN_QUERY_LENGTH ? (
                <View style={styles.stateContainer}>
                  <Text style={styles.stateText}>Type at least 2 characters</Text>
                </View>
              ) : results.length === 0 ? (
                <View style={styles.stateContainer}>
                  <Text style={styles.stateText}>Nothing found</Text>
                </View>
              ) : (
                <View style={styles.group}>
                  <Text style={styles.groupTitle}>Results</Text>
                  {results.map((chat) => (
                    <ChatRow
                      key={`${chat.type}-${chat.id}`}
                      chat={chat}
                      onPress={() => handleSelectChat(chat)}
                    />
                  ))}
                </View>
              )
            ) : (
              <View style={styles.group}>
                <Text style={styles.groupTitle}>Recent chats</Text>
                {recent.length === 0 ? (
                  <View style={styles.stateContainer}>
                    <Text style={styles.stateText}>No recent chats</Text>
                  </View>
                ) : (
                  recent.map((chat) => (
                    <ChatRow
                      key={`${chat.type}-${chat.id}`}
                      chat={chat}
                      onPress={() => handleSelectChat(chat)}
                    />
                  ))
                )}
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
  const isChannel = chat.type === 'channel';
  const subtitle = formatSubtitle(chat);
  const hasUnread = chat.unread_count !== undefined && chat.unread_count > 0;
  const avatarUrl = resolveAvatarUri(chat.avatar);

  return (
    <TouchableOpacity style={styles.chatRow} activeOpacity={0.7} onPress={onPress}>
      {avatarUrl ? (
        <Image
          source={{ uri: avatarUrl }}
          style={isChannel ? styles.avatarSquare : styles.avatarCircle}
        />
      ) : (
        <View style={isChannel ? styles.avatarPlaceholderSquare : styles.avatarPlaceholderCircle}>
          <Text style={styles.avatarPlaceholderText}>
            {(chat.name || '?').charAt(0).toUpperCase()}
          </Text>
        </View>
      )}
      <View style={styles.chatInfo}>
        <Text style={styles.chatName} numberOfLines={1}>
          {chat.name}
        </Text>
        {subtitle.length > 0 && <Text style={styles.chatSubtitle}>{subtitle}</Text>}
      </View>

      {hasUnread && (
        <View style={styles.unreadBadge}>
          <Text style={styles.unreadBadgeText}>
            {chat.unread_count! > 99 ? '99+' : chat.unread_count}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-start',
  },
  card: {
    marginHorizontal: 16,
    maxHeight: '55%',
    borderRadius: 14,
    backgroundColor: '#14181f',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 44,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  searchContainerActive: {
    borderBottomColor: 'rgba(78, 205, 196, 0.3)',
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    color: '#ffffff',
    fontFamily: 'MyCustomFont',
    fontSize: 15,
    padding: 0,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  listWrapper: {
    paddingHorizontal: 12,
  },
  listContent: {
    paddingTop: 10,
    paddingBottom: 12,
  },
  stateContainer: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 8,
  },
  stateText: {
    color: '#6b7280',
    fontFamily: 'MyCustomFont',
    fontSize: 14,
  },
  group: {
    marginBottom: 4,
  },
  groupTitle: {
    color: '#6b7280',
    fontFamily: 'MyCustomFont',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 12,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    marginRight: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  avatarPlaceholderCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#4ecdc4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarSquare: {
    width: 42,
    height: 42,
    borderRadius: 10,
    marginRight: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  avatarPlaceholderSquare: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#4ecdc4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarPlaceholderText: {
    color: '#0a0c10',
    fontFamily: 'MyCustomFont',
    fontSize: 17,
    fontWeight: '600',
  },
  chatInfo: {
    flex: 1,
    minWidth: 0,
  },
  chatName: {
    color: '#ffffff',
    fontFamily: 'MyCustomFont',
    fontSize: 15,
    fontWeight: '600',
  },
  chatSubtitle: {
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
    marginLeft: 8,
  },
  unreadBadgeText: {
    color: '#0a0c10',
    fontFamily: 'MyCustomFont',
    fontSize: 11,
    fontWeight: '700',
  },
});
