import { Channel, CreateChannelRequest } from '@/dto/channels';
import { SearchedChat, StartСommunitiesData } from '@/dto/chats';
import { CreateGroup, Group } from '@/dto/group';
import { PersonalChat } from '@/dto/personalChat';
import { useUserPresence } from '@/store/useUserPresence';
import Feather from '@expo/vector-icons/Feather';

import { Block } from '@/dto/messenger';
import dayjs from "dayjs";
import 'dayjs/locale/ru';
import { useMemo, useRef, useState } from "react";
import { Animated, Image, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ChatInfoFormation } from '../chatView/ChatInfoFormation';
import { CreateCommunity } from "../modals/createCommunity";
import { SearchChatsModal } from "../modals/searchChats";
import { CommunitiesListSkeleton } from './CommunitiesListSkeleton';

dayjs.locale('en');

const formatMessageTime = (dateString: string | number) => {
  if (!dateString) return '';

  const num = Number(dateString);
  const date = Number.isFinite(num)
    ? dayjs(num < 1e12 ? num * 1000 : num)
    : dayjs(dateString);

  if (!date.isValid()) return '';

  const now = dayjs();

  if (date.isSame(now, 'day')) {
    return date.format('HH:mm');
  } else if (date.isSame(now, 'week')) {
    return date.format('dddd');
  } else {
    return date.format('DD.MM.YYYY');
  }
};


const switchMessageByType = (block: Block): string => {
  switch (block.type) {
    case 'invest chart':
      return 'invest chart 📈';
    case 'math chart':
      return 'math chart 📐';
    case 'geo':
      return 'geolocation 📍';
    case 'voice':
      return 'voice message 🎤';
    case 'contact':
      return 'contact 📱';
    case 'file':
      return 'file 📁';
    case 'image':
      return 'image 🖼️';
    case 'video':
      return 'video 📹';
    case 'ring':
      return 'ring message 📹';
    case 'audio':
      return 'audio 🔊';
    default:
      return block.message ?? '';
  }
};


const truncateMessage = (rawMessage: unknown, maxLength = 45): string => {
  if (rawMessage == null) return 'No messages yet';

  let text: string;

  if (typeof rawMessage === 'string') {
    text = rawMessage;
  } else if (typeof rawMessage === 'object') {
    const messageObject = rawMessage as {
      message?: unknown;
      text?: unknown;
    };

    const content = messageObject.message ?? messageObject.text;

    if (typeof content === 'string') {
      text = content;
    } else if (content != null) {
      text = String(content);
    } else {
      return 'No messages yet';
    }
  } else {
    text = String(rawMessage);
  }

  try {
    const parsed: unknown = JSON.parse(text);

    if (Array.isArray(parsed)) {
      if (parsed.length === 0) {
        return 'No messages yet';
      }

      const firstBlock = parsed.find(
        (block): block is Block =>
          typeof block === 'object' &&
          block !== null &&
          'type' in block &&
          typeof (block as { type?: unknown }).type === 'string'
      );

      if (firstBlock) {
        // Если тип не 'text' — выводим человекочитаемое описание типа
        if (firstBlock.type !== 'text') {
          return switchMessageByType(firstBlock);
        }

        if (firstBlock.message) {
          text = firstBlock.message;
        }
      }
    }
  } catch { }

  return text.length > maxLength
    ? `${text.substring(0, maxLength)}...`
    : text;
};


const truncateName = (name: string, maxLength = 20) => {
  if (!name) return "Unknown";
  if (name.length <= maxLength) return name;
  return name.substring(0, maxLength) + '...';
};

const firstLetter = (name?: string | null): string => {
  if (!name || typeof name !== 'string' || name.length === 0) return '?';
  return name.charAt(0).toUpperCase();
};

type FilterType = 'all' | 'personal_chat' | 'group' | 'channel';
type SortType = 'recent' | 'oldest' | 'alphabetical';

const getCommunityName = (community: StartСommunitiesData): string => {
  if (!community || !community.communities) return '';
  if (community.type === 'personal_chat') {
    const personalChat = community.communities as PersonalChat;
    return personalChat?.name ?? '';
  } else if (community.type === 'group') {
    const group = community.communities as Group;
    return group?.name ?? '';
  } else if (community.type === 'channel') {
    const channel = community.communities as Channel;
    return channel?.name ?? '';
  }
  return '';
};

const getCommunityId = (community: StartСommunitiesData): string => {
  if (!community || !community.communities) return String(Math.random());
  if (community.type === 'personal_chat') {
    const personalChat = community.communities as PersonalChat;
    return String(personalChat?.id || personalChat?.user_id || '');
  } else if (community.type === 'group') {
    const group = community.communities as Group;
    return String(group?.id ?? '');
  } else if (community.type === 'channel') {
    const channel = community.communities as Channel;
    return String(channel?.id ?? '');
  }
  return String((community.communities as any)?.id || Math.random());
};
const OnlineBadge = ({ userId }: { userId: string }) => {
  const isOnline = useUserPresence((s) => (userId ? s.onlineUsers.has(userId) : false));
  if (!isOnline) return null;
  return <View style={styles.onlineBadge} />;
};

const UnreadBadge = ({ unread }: { unread: number }) => {
  if (unread <= 0) return null;
  return (
    <View style={styles.unreadBadge}>
      <Text style={styles.unreadBadgeText}>{unread > 99 ? '99+' : unread}</Text>
    </View>
  );
};

const PersonalChatCard = ({ community }: { community: StartСommunitiesData }) => {
  const { last_message, sended_at, unread_messages } = community;
  const unread = unread_messages || 0;
  const personalChat = community.communities as PersonalChat;
  const username = personalChat?.name || '';
  const avatarUrl =
    personalChat?.avatar && personalChat.avatar.length > 0
      ? personalChat.avatar[0]
      : 'https://gstatic.com';

  if (!username) return null;

  return (
    <View style={[styles.cardContainer, unread > 0 && styles.cardContainerUnread]}>
      <View style={styles.cardContent}>
        <View style={styles.avatarContainer}>
          <Image source={{ uri: avatarUrl }} style={styles.avatarCircle} />
          <OnlineBadge userId={personalChat?.user_id ?? ''} />
        </View>

        <View style={styles.infoContainer}>
          <View style={styles.headerRow}>
            <Text style={[styles.username, unread > 0 && styles.usernameUnread]} numberOfLines={1}>
              {truncateName(username)}
            </Text>
            <Text style={styles.time}>{formatMessageTime(sended_at)}</Text>
          </View>

          <Text style={[styles.lastMessage, unread > 0 && styles.lastMessageUnread]} numberOfLines={1}>
            {truncateMessage(last_message)}
          </Text>
        </View>

        <UnreadBadge unread={unread} />
      </View>
    </View>
  );
};

type CommunityCardMeta = StartСommunitiesData & {
  last_message_topic_id?: string;
  last_message_sender_id?: string;
  last_message_username?: string;
  last_message_is_system?: boolean;
  last_message_is_my?: boolean;
};

type ChannelWithTopics = Channel & {
  topics?: {
    id: string;
    name: string;
  }[];
};

type MessageObject = {
  message?: unknown;
  chat_id?: string;
  sender_id?: string;
  is_system?: boolean;
  isSystem?: boolean;
  is_my?: boolean;
};

const parseLastMessagePreview = (
  community: StartСommunitiesData,
  getPresence: (userId: string) => { user_name?: string } | undefined
) => {
  const chat = community as CommunityCardMeta;
  const rawLastMessage: unknown = community.last_message;

  let messageObject: MessageObject | null = null;
  let messageText = '';

  if (typeof rawLastMessage === 'string') {
    messageText = rawLastMessage;

    try {
      const parsed: unknown = JSON.parse(rawLastMessage);

      if (
        parsed !== null &&
        typeof parsed === 'object' &&
        !Array.isArray(parsed) &&
        ('message' in parsed ||
          'chat_id' in parsed ||
          'sender_id' in parsed ||
          'is_system' in parsed)
      ) {
        messageObject = parsed as MessageObject;
        messageText =
          typeof messageObject.message === 'string'
            ? messageObject.message
            : messageObject.message != null
              ? JSON.stringify(messageObject.message)
              : '';
      }
    } catch {
      // Обычный текст — оставляем как есть.
    }
  } else if (rawLastMessage !== null && typeof rawLastMessage === 'object') {
    messageObject = rawLastMessage as MessageObject;
    messageText =
      typeof messageObject.message === 'string'
        ? messageObject.message
        : messageObject.message != null
          ? JSON.stringify(messageObject.message)
          : '';
  }

  const senderId = messageObject?.sender_id ?? chat.last_message_sender_id;
  const sender = senderId ? getPresence(senderId) : undefined;

  const isSystem =
    messageObject?.is_system === true ||
    messageObject?.isSystem === true ||
    chat.last_message_is_system === true;

  const isMyMessage =
    messageObject?.is_my === true ||
    String(messageObject?.is_my) === 'true' ||
    chat.last_message_is_my === true;

  const authorLabel = isSystem
    ? 'system'
    : isMyMessage
      ? 'me'
      : sender?.user_name || chat.last_message_username || 'unknown user';

  const hasText = messageText.trim().length > 0;
  const bodyText = hasText ? truncateMessage(messageText) : 'No messages yet';

  return {
    messageObject,
    authorLabel,
    hasText,
    bodyText,
  };
};
const GroupCard = ({ community }: { community: StartСommunitiesData }) => {
  const { sended_at, unread_messages } = community;
  const unread = unread_messages || 0;
  const group = community.communities as Group;
  const groupName = group?.name ?? '';
  const groupAvatar = group?.avatar_links ?? '';
  const getPresence = useUserPresence((state) => state.getPresence);

  const { authorLabel, hasText, bodyText } = parseLastMessagePreview(
    community,
    getPresence
  );

  return (
    <View style={[styles.cardContainer, unread > 0 && styles.cardContainerUnread]}>
      <View style={styles.cardContent}>
        <View style={styles.avatarContainer}>
          {groupAvatar && groupAvatar[0]?.startsWith('http') ? (
            <Image source={{ uri: groupAvatar[0] }} style={styles.avatarCircle} />
          ) : (
            <View style={styles.avatarPlaceholderCircle}>
              <Text style={styles.avatarPlaceholderText}>{firstLetter(groupName)}</Text>
            </View>
          )}
        </View>

        <View style={styles.infoContainer}>
          <View style={styles.headerRow}>
            <Text style={[styles.username, unread > 0 && styles.usernameUnread]} numberOfLines={1}>
              {truncateName(groupName)}
            </Text>
            <Text style={styles.time}>
              {sended_at ? formatMessageTime(sended_at) : ''}
            </Text>
          </View>

          <Text style={[styles.lastMessage, unread > 0 && styles.lastMessageUnread]} numberOfLines={1}>
            {hasText ? (
              <Text style={styles.authorName}>{authorLabel}: </Text>
            ) : null}
            {bodyText}
          </Text>
        </View>

        <UnreadBadge unread={unread} />
      </View>
    </View>
  );
};

const ChannelCard = ({ community }: { community: StartСommunitiesData }) => {
  const chat = community as CommunityCardMeta;
  const channel = community.communities as ChannelWithTopics;
  const getPresence = useUserPresence((state) => state.getPresence);

  const unread = community.unread_messages || 0;
  const channelName = channel?.name ?? '';
  const channelIcon = channel?.icon_urls?.[0] ?? '';

  const { messageObject, authorLabel, hasText, bodyText } = parseLastMessagePreview(
    community,
    getPresence
  );

  const topicId = messageObject?.chat_id ?? chat.last_message_topic_id;
  const topicName =
    channel?.topics?.find((topic) => String(topic.id) === String(topicId))?.name ?? '';

  return (
    <View style={[styles.cardContainer, unread > 0 && styles.cardContainerUnread]}>
      <View style={styles.cardContent}>
        <View style={styles.avatarContainer}>
          {channelIcon.startsWith('http') ? (
            <Image source={{ uri: channelIcon }} style={styles.avatarSquare} />
          ) : (
            <View style={styles.avatarPlaceholderSquare}>
              <Text style={styles.avatarPlaceholderText}>
                {firstLetter(channelName)}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.infoContainer}>
          <View style={styles.headerRow}>
            <Text
              style={[styles.username, unread > 0 && styles.usernameUnread]}
              numberOfLines={1}
            >
              {truncateName(channelName)}
            </Text>
            <Text style={styles.time}>
              {community.sended_at ? formatMessageTime(community.sended_at) : ''}
            </Text>
          </View>

          {!!topicName && (
            <View style={styles.topicChip}>
              <Text style={styles.topicChipText} numberOfLines={1}>
                {`# ${topicName}`}
              </Text>
            </View>
          )}

          <Text
            style={[styles.lastMessage, unread > 0 && styles.lastMessageUnread]}
            numberOfLines={1}
          >
            {hasText ? (
              <Text style={styles.authorName}>{authorLabel}: </Text>
            ) : null}
            {bodyText}
          </Text>
        </View>

        <UnreadBadge unread={unread} />
      </View>
    </View>
  );
};

const CommunitiesCard = ({ community }: { community: StartСommunitiesData }) => {
  switch (community.type) {
    case 'personal_chat':
      return <PersonalChatCard community={community} />;
    case 'group':
      return <GroupCard community={community} />;
    case 'channel':
      return <ChannelCard community={community} />;
    default:
      return null;
  }
};
export function CommunitiesList(props: {
  communities: Record<string, StartСommunitiesData>;
  isLoading?: boolean;
  onClick: (community: StartСommunitiesData) => void;
  createChannel: (body: CreateChannelRequest) => Promise<Channel>;
  createGroup: (body: CreateGroup) => Promise<Group>;
}) {
  const [isModalVisible, setIsModalVisible] = useState<boolean>(false);
  const [isAtTop, setIsAtTop] = useState(true);
  const [isSearchModalVisible, setIsSearchModalVisible] = useState<boolean>(false);
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [sortType, setSortType] = useState<SortType>('recent');
  const [isFilterModalVisible, setIsFilterModalVisible] = useState<boolean>(false);
  const [searchedUserProfile, setSearchedUserProfile] = useState<PersonalChat | null>(null);

  const buttonAnim = useRef(new Animated.Value(1)).current;
  const searchAnim = useRef(new Animated.Value(1)).current;

  const communitiesArray = useMemo(
    () => Object.values(props.communities ?? {}),
    [props.communities]
  );

  const filterByType = (community: StartСommunitiesData) => {
    if (filterType === 'all') return true;
    return community.type === filterType;
  };

  const getSortTimestamp = (c: StartСommunitiesData): number => {
    const raw =
      c.sended_at ||
      (c.communities as any)?.updated_at ||
      (c.communities as any)?.created_at;
    const ts = raw ? dayjs(raw).valueOf() : 0;
    return Number.isFinite(ts) && ts > 0 ? ts : 0;
  };


  const sortCommunities = (a: StartСommunitiesData, b: StartСommunitiesData) => {
    switch (sortType) {
      case 'recent':
        return getSortTimestamp(b) - getSortTimestamp(a);
      case 'oldest':
        return getSortTimestamp(a) - getSortTimestamp(b);
      case 'alphabetical': {
        const nameA = getCommunityName(a) ?? '';
        const nameB = getCommunityName(b) ?? '';
        return nameA.localeCompare(nameB);
      }
      default:
        return 0;
    }
  };

  const filteredAndSortedCommunities = useMemo(() => {
    const list = Object.values(props.communities ?? {});
    return list.filter(filterByType).sort(sortCommunities);
  }, [props.communities, filterType, sortType]);

  const handleScroll = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const isTop = offsetY <= 50;

    if (isTop !== isAtTop) {
      setIsAtTop(isTop);

      Animated.spring(buttonAnim, {
        toValue: isTop ? 1 : 0,
        useNativeDriver: true,
        tension: 80,
        friction: 8,
      }).start();

      Animated.spring(searchAnim, {
        toValue: isTop ? 1 : 0,
        useNativeDriver: true,
        tension: 80,
        friction: 8,
      }).start();
    }
  };

  const communityToSearchedChat = (community: StartСommunitiesData): SearchedChat => {
    const id = getCommunityId(community);
    let avatar: string | null = null;

    if (community.type === 'personal_chat') {
      const personalChat = community.communities as any;
      avatar = personalChat?.avatar?.[0] ?? null;
    } else if (community.type === 'group') {
      const group = community.communities as any;
      avatar = group?.avatar_links ?? null;
    } else {
      const channel = community.communities as any;
      avatar = channel?.icon_urls?.[0] ?? null;
    }
    return {
      type: community.type,
      id,
      name: getCommunityName(community),
      avatar,
      last_seen: community.sended_at,
      unread_count: community.unread_messages > 0 ? community.unread_messages : undefined,
    };
  };

  const recentChats = communitiesArray.map(communityToSearchedChat);

  const handleSelectSearchChat = (chat: SearchedChat) => {
    setIsSearchModalVisible(false);

    const chatType = String(chat.type);
    if (chatType === 'personal_chat' || chatType === 'user') {
      const existing = communitiesArray.find(
        (item) => item.type === 'personal_chat' && getCommunityId(item) === chat.id
      );

      if (existing) {
        const pc = existing.communities as PersonalChat;
        const resolvedAvatar = Array.isArray(pc.avatar)
          ? pc.avatar[0] || chat.avatar || ''
          : pc.avatar || chat.avatar || '';

        setSearchedUserProfile({
          ...pc,
          id: pc.id || chat.id,
          user_id: pc.user_id || pc.id || chat.id,
          name: pc.name || chat.name,
          avatar: resolvedAvatar as any,
        });
      } else {
        setSearchedUserProfile({
          id: chat.id,
          user_id: chat.id,
          name: chat.name,
          avatar: (chat.avatar || '') as any,
          createdAt: chat.last_seen || undefined,
        } as unknown as PersonalChat);
      }
      return;
    }

    const community = communitiesArray.find((item) => getCommunityId(item) === chat.id);
    if (community) {
      props.onClick(community);
    }
  };

  const handleGoToSearchedUserChat = () => {
    if (!searchedUserProfile) return;
    const targetUser = searchedUserProfile;
    setSearchedUserProfile(null);

    const existing = communitiesArray.find(
      (item) =>
        item.type === 'personal_chat' &&
        (getCommunityId(item) === targetUser.id ||
          (item.communities as PersonalChat)?.user_id === targetUser.user_id)
    );

    if (existing) {
      props.onClick(existing);
    } else {
      props.onClick({
        type: 'personal_chat',
        communities: targetUser,
        last_message: '',
        sended_at: '',
        unread_messages: 0,
      } as StartСommunitiesData);
    }
  };
  const getFilterLabel = (filter: FilterType) => {
    switch (filter) {
      case 'all': return 'All';
      case 'personal_chat': return 'Personal';
      case 'group': return 'Groups';
      case 'channel': return 'Channels';
    }
  };

  const getSortLabel = (sort: SortType) => {
    switch (sort) {
      case 'recent': return 'Recent';
      case 'oldest': return 'Oldest';
      case 'alphabetical': return 'A-Z';
    }
  };

  const getFilterCount = () => {
    if (filterType === 'all' && sortType === 'recent') return 0;
    let count = 0;
    if (filterType !== 'all') count++;
    if (sortType !== 'recent') count++;
    return count;
  };

  const hasActiveFilters = filterType !== 'all' || sortType !== 'recent';
  const searchWrapperHeight = hasActiveFilters ? 90 : 60;

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.searchWrapper,
          {
            height: searchWrapperHeight,
            transform: [
              {
                translateY: searchAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-searchWrapperHeight, 0],
                }),
              },
            ],
            opacity: searchAnim,
          },
        ]}
      >
        <View style={styles.searchContainer}>
          <TouchableOpacity
            style={styles.searchInputWrapper}
            activeOpacity={0.7}
            onPress={() => setIsSearchModalVisible(true)}
          >
            <Feather name="search" size={18} color="#6b7280" style={styles.searchIcon} />
            <Text style={styles.searchPlaceholder}>Search communities...</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterButton, getFilterCount() > 0 && styles.filterButtonActive]}
            activeOpacity={0.7}
            onPress={() => setIsFilterModalVisible(true)}
          >
            <Feather
              name="filter"
              size={20}
              color={getFilterCount() > 0 ? '#4ecdc4' : '#ffffff'}
            />
            {getFilterCount() > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{getFilterCount()}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {hasActiveFilters && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterChipsContainer}
            contentContainerStyle={styles.filterChipsContent}
          >
            {filterType !== 'all' && (
              <View style={styles.filterChip}>
                <Text style={styles.filterChipText}>Type: {getFilterLabel(filterType)}</Text>
                <TouchableOpacity
                  onPress={() => setFilterType('all')}
                  style={styles.filterChipRemove}
                >
                  <Feather name="x" size={12} color="#6b7280" />
                </TouchableOpacity>
              </View>
            )}
            {sortType !== 'recent' && (
              <View style={styles.filterChip}>
                <Text style={styles.filterChipText}>Sort: {getSortLabel(sortType)}</Text>
                <TouchableOpacity
                  onPress={() => setSortType('recent')}
                  style={styles.filterChipRemove}
                >
                  <Feather name="x" size={12} color="#6b7280" />
                </TouchableOpacity>
              </View>
            )}
            {hasActiveFilters && (
              <TouchableOpacity
                style={styles.filterChipClear}
                onPress={() => {
                  setFilterType('all');
                  setSortType('recent');
                }}
              >
                <Text style={styles.filterChipClearText}>Clear all</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        )}
      </Animated.View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingTop: searchWrapperHeight + 8 }]}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {props.isLoading ? (
          <CommunitiesListSkeleton />
        ) : filteredAndSortedCommunities.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Feather name="inbox" size={40} color="#4a4f5e" />
            <Text style={styles.emptyText}>No communities found</Text>
            <Text style={styles.emptySubText}>
              {hasActiveFilters
                ? 'Try adjusting your filters'
                : 'Tap + to create a new chat or channel'}
            </Text>
          </View>
        ) : (
          filteredAndSortedCommunities.map((community, index) => {
            const id = getCommunityId(community);
            return (
              <TouchableOpacity
                key={`${community.type}_${id}_${index}`}
                onPress={() => props.onClick(community)}
                activeOpacity={0.7}
              >
                <CommunitiesCard community={community} />
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <Animated.View
        style={[
          styles.floatingButton,
          {
            transform: [
              {
                scale: buttonAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.8, 1],
                }),
              },
            ],
            opacity: buttonAnim,
          },
        ]}
      >
        <TouchableOpacity
          style={styles.floatingButtonTouch}
          activeOpacity={0.8}
          onPress={() => setIsModalVisible(true)}
        >
          <Text style={styles.floatingButtonText}>+</Text>
        </TouchableOpacity>
      </Animated.View>
      <Modal
        visible={isFilterModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsFilterModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsFilterModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filters</Text>
              <TouchableOpacity
                onPress={() => setIsFilterModalVisible(false)}
                style={styles.modalClose}
              >
                <Feather name="x" size={22} color="#ffffff" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>Type</Text>
              <View style={styles.filterOptions}>
                {(['all', 'personal_chat', 'group', 'channel'] as FilterType[]).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[styles.filterOption, filterType === type && styles.filterOptionActive]}
                    onPress={() => setFilterType(type)}
                  >
                    <Text
                      style={[
                        styles.filterOptionText,
                        filterType === type && styles.filterOptionTextActive,
                      ]}
                    >
                      {getFilterLabel(type)}
                    </Text>
                    {filterType === type && <Feather name="check" size={16} color="#4ecdc4" />}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>Sort by</Text>
              <View style={styles.filterOptions}>
                {(['recent', 'oldest', 'alphabetical'] as SortType[]).map((sort) => (
                  <TouchableOpacity
                    key={sort}
                    style={[styles.filterOption, sortType === sort && styles.filterOptionActive]}
                    onPress={() => setSortType(sort)}
                  >
                    <Text
                      style={[
                        styles.filterOptionText,
                        sortType === sort && styles.filterOptionTextActive,
                      ]}
                    >
                      {getSortLabel(sort)}
                    </Text>
                    {sortType === sort && <Feather name="check" size={16} color="#4ecdc4" />}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={styles.resetButton}
              onPress={() => {
                setFilterType('all');
                setSortType('recent');
              }}
            >
              <Text style={styles.resetButtonText}>Reset all filters</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <CreateCommunity
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        createChannel={props.createChannel}
        createGroup={props.createGroup}
      />

      <SearchChatsModal
        visible={isSearchModalVisible}
        onClose={() => setIsSearchModalVisible(false)}
        recentChats={recentChats}
        onSelectChat={handleSelectSearchChat}
        topOffset={90}
      />

      {searchedUserProfile && (
        <ChatInfoFormation
          visible={!!searchedUserProfile}
          type="personal_chat"
          community={searchedUserProfile}
          otherUser={searchedUserProfile}
          isInteractUsers={false}
          onClose={() => setSearchedUserProfile(null)}
          onGoToChat={handleGoToSearchedUserChat}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0c10',
  },

  searchWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: '#0a0c10',
    overflow: 'hidden',
    paddingTop: 8,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 6,
    gap: 10,
  },

  searchInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#14181f',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    shadowColor: '#4ecdc4',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },

  searchIcon: {
    marginRight: 10,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'MyCustomFont',
    color: '#6b7280',
  },

  filterButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    position: 'relative',
  },

  filterButtonActive: {
    backgroundColor: 'rgba(78, 205, 196, 0.1)',
  },
  filterBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: '#4ecdc4',
    borderRadius: 8,
    minWidth: 14,
    height: 14,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },

  filterBadgeText: {
    color: '#0a0c10',
    fontSize: 8,
    fontWeight: '700',
  },

  filterChipsContainer: {
    maxHeight: 30,
    marginBottom: 4,
  },

  filterChipsContent: {
    paddingHorizontal: 16,
    gap: 6,
    paddingBottom: 4,
  },

  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(78, 205, 196, 0.15)',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(78, 205, 196, 0.3)',
    height: 26,
  },

  filterChipText: {
    color: '#4ecdc4',
    fontSize: 11,
    fontFamily: 'MyCustomFont',
    marginRight: 3,
  },

  filterChipRemove: {
    padding: 2,
    marginLeft: 2,
  },

  channelStructure: {
    marginTop: 8,
    gap: 8,
  },

  directoryBlock: {
    paddingLeft: 8,
    borderLeftWidth: 2,
    borderLeftColor: 'rgba(78, 205, 196, 0.35)',
  },

  directoryName: {
    color: '#4ecdc4',
    fontSize: 12,
    fontFamily: 'MyCustomFont',
    fontWeight: '600',
    marginBottom: 4,
  },

  topicRow: {
    paddingLeft: 8,
    marginTop: 3,
  },

  topicName: {
    color: '#d1d5db',
    fontSize: 12,
    fontFamily: 'MyCustomFont',
  },

  topicMessage: {
    color: '#8b8f9c',
    fontSize: 11,
    fontFamily: 'MyCustomFont',
    marginTop: 2,
  },

  channelMeta: {
    color: '#6b7280',
    fontSize: 11,
    fontFamily: 'MyCustomFont',
    marginTop: 4,
  },

  filterChipClear: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    height: 26,
    justifyContent: 'center',
  },

  filterChipClearText: {
    color: '#6b7280',
    fontSize: 11,
    fontFamily: 'MyCustomFont',
  },

  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },

  cardContainer: {
    position: 'relative',
    marginBottom: 10,
    borderRadius: 14,
    backgroundColor: '#14181f',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 2,
  },
  cardContainerUnread: {
    borderColor: '#4ecdc4',
  },

  usernameUnread: {
    fontWeight: '700',
    color: '#ffffff',
  },

  lastMessageUnread: {
    color: '#ffffff',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    minHeight: 72,
  },

  avatarContainer: {
    position: 'relative',
    marginRight: 12,
    flexShrink: 0,
  },

  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },

  avatarPlaceholderCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#4ecdc4',
    justifyContent: 'center',
    alignItems: 'center',
  },

  avatarSquare: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },

  avatarPlaceholderSquare: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#4ecdc4',
    justifyContent: 'center',
    alignItems: 'center',
  },

  avatarPlaceholderText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#0a0c10',
  },

  onlineBadge: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4ecdc4',
    borderWidth: 1.5,
    borderColor: '#14181f',
  },

  infoContainer: {
    flex: 1,
    minWidth: 0,
  },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },

  username: {
    fontSize: 15,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },

  time: {
    fontSize: 11,
    fontFamily: 'MyCustomFont',
    color: '#6b7280',
    flexShrink: 0,
  },

  lastMessage: {
    fontSize: 13,
    fontFamily: 'MyCustomFont',
    color: '#8b8f9c',
    lineHeight: 17,
  },

  channelDescription: {
    fontSize: 11,
    fontFamily: 'MyCustomFont',
    color: '#5a5f6e',
    marginTop: 2,
  },

  topicChip: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    marginTop: 3,
    marginBottom: 2,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 3,
    backgroundColor: 'rgba(91, 140, 255, 0)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(46, 62, 99, 0.17)',
  },
  topicChipText: {
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
    color: '#5B8CFF',
  },

  authorName: {
    color: '#8A8A8F',
    fontWeight: '500',
  },

  unreadBadge: {
    alignSelf: 'center',
    marginLeft: 10,
    zIndex: 3,
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#4ecdc4',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    shadowColor: '#4ecdc4',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: 6,
    elevation: 4,
  },

  unreadBadgeText: {
    color: '#0a0c10',
    fontFamily: 'MyCustomFont',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 14,
    textAlign: 'center',
  },

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 10,
  },

  emptyText: {
    fontSize: 16,
    fontFamily: 'MyCustomFont',
    color: '#6b7280',
  },

  emptySubText: {
    fontSize: 13,
    fontFamily: 'MyCustomFont',
    color: '#4a4f5e',
    textAlign: 'center',
  },

  floatingButton: {
    position: 'absolute',
    bottom: 40,
    right: 24,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4ecdc4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 6,
  },

  floatingButtonTouch: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },

  floatingButtonText: {
    fontSize: 30,
    color: '#0a0c10',
    fontWeight: '600',
    marginTop: -1,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalContent: {
    backgroundColor: '#14181f',
    borderRadius: 18,
    padding: 24,
    width: '100%',
    maxWidth: 380,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },

  modalTitle: {
    fontSize: 20,
    fontFamily: 'MyCustomFont',
    color: '#ffffff',
    fontWeight: '600',
  },

  modalClose: {
    padding: 4,
  },

  modalSection: {
    marginBottom: 18,
  },

  modalSectionTitle: {
    fontSize: 12,
    fontFamily: 'MyCustomFont',
    color: '#8b8f9c',
    marginBottom: 10,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },

  filterOptions: {
    gap: 6,
  },

  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },

  filterOptionActive: {
    borderColor: '#4ecdc4',
    backgroundColor: 'rgba(78, 205, 196, 0.1)',
  },

  filterOptionText: {
    fontSize: 14,
    fontFamily: 'MyCustomFont',
    color: '#8b8f9c',
  },

  filterOptionTextActive: {
    color: '#ffffff',
  },

  resetButton: {
    marginTop: 6,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },

  resetButtonText: {
    fontSize: 13,
    fontFamily: 'MyCustomFont',
    color: '#6b7280',
  },
});
