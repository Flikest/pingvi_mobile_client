// ChatInfoFormation.tsx
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from '@react-native-community/blur';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  Image,
  Linking,
  Modal,
  PanResponder,
  SafeAreaView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getUserById } from '@/api/sso';
import { Channel, ChannelMember } from '@/dto/channels';
import { Group, GroupMember } from '@/dto/group';
import { PersonalChat } from '@/dto/personalChat';
import { User } from '@/dto/sso';
import { useUserPresence } from '@/store/useUserPresence';
import { formatMessageTime } from '../../../shared/timeFormat';
import { useChannelMembers } from '../../../store/useChannelMembers';
import { useUsersInChat } from '../../../store/useUsersInChat';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const AVATAR_SIZE = 112;
const AVATAR_RING = 128;
const HEADER_COLLAPSE_START = 40;
const HEADER_COLLAPSE_END = 180;

const OVERSCROLL_RANGE = 260;
const EXPANDED_CARD_MAX_WIDTH = SCREEN_WIDTH - 32;
const EXPANDED_CARD_MAX_HEIGHT = 360;
const EXPANDED_CARD_SIZE = Math.min(EXPANDED_CARD_MAX_WIDTH, EXPANDED_CARD_MAX_HEIGHT);
const EXPANDED_CARD_RADIUS = 20;

type TabType = 'members' | 'media' | 'files' | 'links';

interface ChatInfoFormationProps {
  visible: boolean;
  type: 'personal_chat' | 'group' | 'channel';
  community: PersonalChat | Channel | Group;
  onClose: () => void;
  onEdit?: () => void;
  onLeave?: () => void;
  onMute?: () => void;
  onClearHistory?: () => void;
  isInteractUsers: boolean;
  onlineCount?: number;
  onGoToChat?: () => void;
  onUserPress?: (userId: string) => void;
  otherUser?: PersonalChat | ChannelMember | GroupMember;
}

interface DisplayUser {
  id: string;
  name: string;
  avatar: string | null;
  last_time_entered?: string;
  is_muted?: boolean;
  role_id?: string;
  is_admin?: boolean;
  nickname?: string;
}

const toArray = (v: any): string[] => {
  if (!v) return [];
  if (Array.isArray(v)) return v.filter((x): x is string => typeof x === 'string' && !!x);
  if (typeof v === 'string') return v ? [v] : [];
  return [];
};

export function ChatInfoFormation(props: ChatInfoFormationProps) {
  const {
    visible,
    type,
    community,
    onClose,
    onEdit,
    onLeave,
    onMute,
    onClearHistory,
    onlineCount = 0,
    onGoToChat,
    onUserPress,
    otherUser,
  } = props;

  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;
  const overscrollY = useRef(new Animated.Value(0)).current;

  const [selectedMedia, setSelectedMedia] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>(
    type === 'personal_chat' ? 'media' : 'members'
  );
  const [displayUsers, setDisplayUsers] = useState<DisplayUser[]>([]);
  const [avatarViewerVisible, setAvatarViewerVisible] = useState(false);
  const [avatarViewerIndex, setAvatarViewerIndex] = useState(0);
  const [user, setUser] = useState<User>();
  const [overscrollIndex, setOverscrollIndex] = useState(0);

  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentShift = useRef(new Animated.Value(20)).current;
  useEffect(() => {
    if (!visible) return;
    contentOpacity.setValue(0);
    contentShift.setValue(20);
    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.spring(contentShift, {
        toValue: 0,
        speed: 18,
        bounciness: 6,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible, activeTab, contentOpacity, contentShift]);

  const tabIndicatorX = useRef(new Animated.Value(0)).current;

  const getMemberRole = useChannelMembers((s) => s.getMemberRole);
  const members = useChannelMembers((s) => s.members);
  const userPresences = useUserPresence((s) => s.presences);
  const usersInChat = useUsersInChat((s) => s.membersInChat);

  const fetchUser = useCallback(async () => {
    if (!otherUser?.user_id) return;
    const u = await getUserById(otherUser.user_id as string);
    setUser(u);
  }, [otherUser?.user_id]);

  useEffect(() => {
    if (type === 'personal_chat' && otherUser?.user_id) fetchUser();
  }, [type, otherUser?.user_id, fetchUser]);

  const mediaItems = [
    'https://i.pinimg.com/1200x/80/41/61/8041616e313acea5c7f75d59245d9643.jpg',
    'https://i.pinimg.com/736x/fe/36/18/fe361875a7911fdf32e7cee297ee573f.jpg',
    'https://i.pinimg.com/736x/9e/17/0c/9e170cf03d95a726bedb4dd7dfbb8366.jpg',
    'https://i.pinimg.com/736x/18/79/86/187986ae105aa91dd97e8a7a59450bd7.jpg',
    'https://i.pinimg.com/736x/fe/36/18/fe361875a7911fdf32e7cee297ee573f.jpg',
    'https://i.pinimg.com/736x/9e/17/0c/9e170cf03d95a726bedb4dd7dfbb8366.jpg',
  ];

  const filesItems = [
    { id: '1', name: 'Document.pdf', size: '2.4 MB', icon: 'document-text' },
    { id: '2', name: 'Image_001.jpg', size: '856 KB', icon: 'image' },
    { id: '3', name: 'Presentation.pptx', size: '5.1 MB', icon: 'document' },
    { id: '4', name: 'Data.csv', size: '1.2 MB', icon: 'document' },
    { id: '5', name: 'Video.mp4', size: '156 MB', icon: 'videocam' },
  ];

  const linksItems = [
    { id: '1', url: 'https://example.com', title: 'Example Website', description: 'This is an example link' },
    { id: '2', url: 'https://google.com', title: 'Google', description: 'Search engine' },
    { id: '3', url: 'https://github.com', title: 'GitHub', description: 'Collaboration platform' },
  ];

  const getUserInfo = useCallback(
    (userId: string): { name: string; avatar: string | null } => {
      const u = usersInChat.get(userId);
      if (u) {
        return {
          name: type === 'channel' ? (u as ChannelMember).nickname : (u as GroupMember).name,
          avatar: toArray(u.avatar)[0] || null,
        };
      }
      return { name: `User ${userId.slice(0, 8)}`, avatar: null };
    },
    [usersInChat, type]
  );

  const updateDisplayUsers = useCallback(() => {
    if (type === 'personal_chat') {
      if (otherUser) {
        const u = otherUser as PersonalChat;
        const presences = userPresences.get(u.id)?.is_online
          ? 'online'
          : userPresences.get(u.id)?.last_seen;
        setDisplayUsers([
          {
            id: u.id,
            name: u.name || 'User',
            avatar: toArray(u.avatar)[0] || null,
            last_time_entered: presences,
          },
        ]);
      } else {
        setDisplayUsers([]);
      }
      return;
    }

    if (type === 'channel' || type === 'group') {
      const arr: DisplayUser[] = [];
      members.forEach((member) => {
        const userInfo = getUserInfo(member.user_id);
        const presences = userPresences.get(member.user_id)?.is_online
          ? 'online'
          : userPresences.get(member.user_id)?.last_seen;
        const baseUser: DisplayUser = {
          id: member.user_id,
          name: userInfo.name,
          avatar: userInfo.avatar,
          is_muted: member.is_muted,
          last_time_entered: presences,
        };
        if ('role_id' in member) {
          const cm = member as ChannelMember;
          arr.push({ ...baseUser, name: cm.nickname || userInfo.name, role_id: cm.role_id });
        } else {
          arr.push({ ...baseUser, is_admin: (member as GroupMember).is_admin });
        }
      });
      setDisplayUsers(arr);
    }
  }, [type, otherUser, members, usersInChat, userPresences, getUserInfo]);

  useEffect(() => {
    updateDisplayUsers();
  }, [updateDisplayUsers, visible]);

  const avatarUrls = useMemo<string[]>(() => {
    if (type === 'personal_chat') {
      const u = otherUser as PersonalChat | undefined;
      return toArray(u?.avatar);
    }
    if (type === 'group') {
      const g = community as Group;
      return toArray(g.avatar_links);
    }
    const ch = community as Channel;
    return toArray(ch.icon_urls);
  }, [type, community, otherUser]);

  const getHeaderInfo = () => {
    if (type === 'personal_chat') {
      const u = otherUser as PersonalChat;
      return {
        name: u?.name || 'User',
        avatar: avatarUrls[0] || null,
        subtitle: u?.createdAt ? `Last seen ${formatMessageTime(u.createdAt)}` : 'Online',
        isOnline: true,
      };
    }
    if (type === 'group') {
      const group = community as Group;
      return {
        name: group.name || 'Group',
        avatar: avatarUrls[0] || null,
        subtitle: `${displayUsers.length} members • ${onlineCount} online`,
        isOnline: onlineCount > 0,
      };
    }
    const channel = community as Channel;
    return {
      name: channel.name || 'Channel',
      avatar: avatarUrls[0] || null,
      subtitle: `${displayUsers.length} members • ${onlineCount} online`,
      isOnline: onlineCount > 0,
    };
  };

  const headerInfo = getHeaderInfo();

  const avatarScale = scrollY.interpolate({
    inputRange: [HEADER_COLLAPSE_START, HEADER_COLLAPSE_END],
    outputRange: [1, 0.62],
    extrapolate: 'clamp',
  });

  const avatarBorderRadius = scrollY.interpolate({
    inputRange: [HEADER_COLLAPSE_START, HEADER_COLLAPSE_END],
    outputRange: [AVATAR_RING / 2, 20],
    extrapolate: 'clamp',
  });

  const avatarInnerBorderRadius = scrollY.interpolate({
    inputRange: [HEADER_COLLAPSE_START, HEADER_COLLAPSE_END],
    outputRange: [AVATAR_SIZE / 2, 16],
    extrapolate: 'clamp',
  });

  const topBarBg = scrollY.interpolate({
    inputRange: [0, 40],
    outputRange: ['rgba(20,24,31,0)', 'rgba(20,24,31,1)'],
    extrapolate: 'clamp',
  });

  const topBarBorder = scrollY.interpolate({
    inputRange: [0, 40],
    outputRange: ['rgba(255,255,255,0)', 'rgba(255,255,255,0.06)'],
    extrapolate: 'clamp',
  });

  const heroTextOpacity = scrollY.interpolate({
    inputRange: [0, 60, 120],
    outputRange: [1, 0.6, 0],
    extrapolate: 'clamp',
  });

  const heroTextShift = scrollY.interpolate({
    inputRange: [0, 120],
    outputRange: [0, -20],
    extrapolate: 'clamp',
  });

  const expandedCardSize = overscrollY.interpolate({
    inputRange: [0, OVERSCROLL_RANGE],
    outputRange: [AVATAR_SIZE, EXPANDED_CARD_SIZE],
    extrapolate: 'clamp',
  });

  const expandedCardRadius = overscrollY.interpolate({
    inputRange: [0, OVERSCROLL_RANGE],
    outputRange: [AVATAR_SIZE / 2, EXPANDED_CARD_RADIUS],
    extrapolate: 'clamp',
  });

  const expandedCardOpacity = overscrollY.interpolate({
    inputRange: [0, 8, OVERSCROLL_RANGE],
    outputRange: [0, 1, 1],
    extrapolate: 'clamp',
  });

  const pullBackdropOpacity = overscrollY.interpolate({
    inputRange: [0, OVERSCROLL_RANGE],
    outputRange: [0, 0.9],
    extrapolate: 'clamp',
  });

  const heroFade = overscrollY.interpolate({
    inputRange: [0, 30, OVERSCROLL_RANGE],
    outputRange: [1, 0.4, 0],
    extrapolate: 'clamp',
  });

  const renderTopBar = () => (
    <Animated.View
      style={[
        styles.topBar,
        {
          paddingTop: insets.top + 8,
          backgroundColor: topBarBg,
          borderBottomColor: topBarBorder,
        },
      ]}
    >
      <TouchableOpacity
        onPress={onClose}
        style={styles.iconBtn}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="arrow-back" size={22} color="#ffffff" />
      </TouchableOpacity>
      <View style={styles.topBarCenter}>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          {headerInfo.name}
        </Text>
        <Text style={styles.topBarSubtitle} numberOfLines={1}>
          {headerInfo.subtitle}
        </Text>
      </View>
      <View style={styles.iconBtn} />
    </Animated.View>
  );

  const renderExpandedCard = () => {
    if (avatarUrls.length === 0) return null;

    return (
      <Animated.View
        pointerEvents="none"
        style={[styles.expandedCardWrap, { opacity: expandedCardOpacity }]}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#0a0c10', opacity: pullBackdropOpacity },
          ]}
        />
        <Animated.View
          style={[
            styles.expandedCard,
            {
              width: expandedCardSize,
              height: expandedCardSize,
              borderRadius: expandedCardRadius,
            },
          ]}
        >
          {avatarUrls.length === 1 ? (
            <Image
              source={{ uri: avatarUrls[0] }}
              style={styles.expandedCardImage}
              resizeMode="cover"
            />
          ) : (
            <Animated.ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              snapToInterval={EXPANDED_CARD_SIZE}
              decelerationRate="fast"
              disableIntervalMomentum
              onMomentumScrollEnd={(e) => {
                const i = Math.round(
                  e.nativeEvent.contentOffset.x / EXPANDED_CARD_SIZE
                );
                setOverscrollIndex(Math.max(0, Math.min(i, avatarUrls.length - 1)));
              }}
              contentContainerStyle={{ width: EXPANDED_CARD_SIZE * avatarUrls.length }}
            >
              {avatarUrls.map((uri, i) => (
                <Image
                  key={`${uri}-${i}`}
                  source={{ uri }}
                  style={styles.expandedCardSlide}
                  resizeMode="cover"
                />
              ))}
            </Animated.ScrollView>
          )}
        </Animated.View>

        {avatarUrls.length > 1 && (
          <View style={styles.expandedDotsRow} pointerEvents="none">
            {avatarUrls.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.expandedDot,
                  i === overscrollIndex && styles.expandedDotActive,
                ]}
              />
            ))}
          </View>
        )}
      </Animated.View>
    );
  };

  const renderHero = () => {
    const showChat = type === 'personal_chat' && onGoToChat;
    return (
      <View style={styles.hero}>
        <Animated.View
          style={{ opacity: Animated.multiply(heroTextOpacity, heroFade), alignItems: 'center' }}
        >
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              setAvatarViewerIndex(0);
              setAvatarViewerVisible(true);
            }}
          >
            <Animated.View style={{ transform: [{ scale: avatarScale }] }}>
              <View style={styles.avatarWrap}>
                <Animated.View
                  style={[
                    styles.avatarRing,
                    {
                      borderRadius: avatarBorderRadius,
                      borderColor: headerInfo.isOnline
                        ? 'rgba(78,205,196,0.3)'
                        : 'rgba(194,165,33,0.3)',
                    },
                  ]}
                >
                  <Animated.View
                    style={[
                      styles.avatarInner,
                      { borderRadius: avatarInnerBorderRadius },
                    ]}
                  >
                    {headerInfo.avatar ? (
                      <Image source={{ uri: headerInfo.avatar }} style={styles.avatarImage} />
                    ) : (
                      <Text style={styles.avatarInitial}>
                        {headerInfo.name.charAt(0).toUpperCase()}
                      </Text>
                    )}
                  </Animated.View>
                </Animated.View>

                {headerInfo.isOnline && (
                  <Animated.View
                    style={[
                      styles.onlineDot,
                      {
                        opacity: scrollY.interpolate({
                          inputRange: [0, 80],
                          outputRange: [1, 0],
                          extrapolate: 'clamp',
                        }),
                      },
                    ]}
                  />
                )}

                {showChat && (
                  <Animated.View
                    style={{
                      opacity: scrollY.interpolate({
                        inputRange: [0, 80],
                        outputRange: [1, 0],
                        extrapolate: 'clamp',
                      }),
                    }}
                  >
                    <TouchableOpacity
                      style={styles.heroAction}
                      onPress={onGoToChat}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="chatbubble-outline" size={18} color="#ffffff" />
                    </TouchableOpacity>
                  </Animated.View>
                )}
              </View>
            </Animated.View>
          </TouchableOpacity>

          <Animated.View
            style={{
              opacity: heroTextOpacity,
              transform: [{ translateY: heroTextShift }],
              alignItems: 'center',
            }}
          >
            <Text style={styles.heroName}>{headerInfo.name}</Text>
            <View style={styles.heroSubRow}>
              <View style={[styles.dot, headerInfo.isOnline && styles.dotOn]} />
              <Text style={styles.heroSub}>{headerInfo.subtitle}</Text>
            </View>
          </Animated.View>
        </Animated.View>
      </View>
    );
  };

  const renderStats = () => {
    if (type === 'personal_chat') return null;
    return (
      <View style={styles.statRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{displayUsers.length}</Text>
          <Text style={styles.statLabel}>Members</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{onlineCount}</Text>
          <Text style={styles.statLabel}>Online</Text>
        </View>
      </View>
    );
  };

  const renderActions = () => {
    const actions =
      type === 'personal_chat'
        ? [{ icon: 'trash-outline', label: 'Clear', onPress: onClearHistory, variant: 'danger' as const }]
        : [
            { icon: 'notifications-off-outline', label: 'Mute', onPress: onMute },
            { icon: 'create-outline', label: 'Edit', onPress: onEdit },
            { icon: 'trash-outline', label: 'Clear', onPress: onClearHistory, variant: 'danger' as const },
            { icon: 'exit-outline', label: 'Leave', onPress: onLeave, variant: 'danger' as const },
          ];
    return (
      <View style={styles.actionsRow}>
        {actions
          .filter((a) => a.onPress)
          .map((a, i) => (
            <ActionButton
              key={i}
              icon={a.icon}
              label={a.label}
              onPress={a.onPress}
              variant={a.variant}
            />
          ))}
      </View>
    );
  };

  const renderTabs = () => {
    const tabs: TabType[] =
      type === 'personal_chat'
        ? ['media', 'files', 'links']
        : ['members', 'media', 'files', 'links'];
    const items = tabs.map((t) => ({
      key: t,
      label:
        t === 'members'
          ? `Members (${displayUsers.length})`
          : t.charAt(0).toUpperCase() + t.slice(1),
    }));
    const index = Math.max(0, tabs.indexOf(activeTab));
    const tabWidth = (SCREEN_WIDTH - 32) / tabs.length;

    Animated.spring(tabIndicatorX, {
      toValue: index * tabWidth,
      useNativeDriver: true,
      speed: 20,
      bounciness: 6,
    }).start();

    return (
      <View style={styles.tabsWrap}>
        <View style={styles.tabsRow}>
          {items.map((it) => (
            <TouchableOpacity
              key={it.key}
              onPress={() => setActiveTab(it.key as TabType)}
              style={styles.tab}
            >
              <Text
                style={[styles.tabText, activeTab === it.key && styles.tabTextActive]}
                numberOfLines={1}
              >
                {it.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.tabsTrack}>
          <Animated.View
            style={[
              styles.tabsIndicator,
              { width: tabWidth, transform: [{ translateX: tabIndicatorX }] },
            ]}
          />
        </View>
      </View>
    );
  };

  const getUserRoleDisplay = (userId: string) => {
    if (type === 'personal_chat') return null;
    const role = getMemberRole(userId);
    if (!role) return null;
    return { name: role.Name || 'Member', color: role.Color || '#888' };
  };

  const handleUserPress = (u: DisplayUser) => {
    if (onUserPress) onUserPress(u.id);
    else Alert.alert('User Profile', `Navigating to ${u.name || 'User'}'s profile`);
  };

  const renderMemberItem = (u: DisplayUser) => {
    const roleInfo = getUserRoleDisplay(u.id);
    const isOnline = u.last_time_entered
      ? Date.now() - new Date(u.last_time_entered).getTime() < 5 * 60 * 1000
      : false;

    return (
      <TouchableOpacity
        key={u.id}
        style={styles.memberItem}
        onPress={() => handleUserPress(u)}
        activeOpacity={0.7}
      >
        {u.avatar ? (
          <Image source={{ uri: u.avatar }} style={styles.memberAvatar} />
        ) : (
          <View style={[styles.memberAvatar, styles.memberAvatarPlaceholder]}>
            <Text style={styles.memberAvatarText}>
              {u.name?.charAt(0)?.toUpperCase() || '?'}
            </Text>
          </View>
        )}
        <View style={styles.memberInfo}>
          <View style={styles.memberNameRow}>
            <Text style={styles.memberName}>{u.name || 'Unknown User'}</Text>
            {u.is_muted && <Ionicons name="volume-mute-outline" size={14} color="#888" />}
            {u.is_admin && (
              <View style={styles.adminBadge}>
                <Text style={styles.adminBadgeText}>Admin</Text>
              </View>
            )}
            {isOnline && <View style={styles.onlineIndicator} />}
          </View>
          <Text style={styles.memberStatus}>
            {isOnline
              ? 'Online now'
              : u.last_time_entered
              ? `Last seen ${formatMessageTime(u.last_time_entered)}`
              : 'Offline'}
          </Text>
        </View>
        {roleInfo && (
          <View style={[styles.roleBadge, { borderColor: roleInfo.color + '40' }]}>
            <View style={[styles.roleDot, { backgroundColor: roleInfo.color }]} />
            <Text style={[styles.roleText, { color: roleInfo.color }]}>{roleInfo.name}</Text>
          </View>
        )}
        <Ionicons name="chevron-forward" size={20} color="#555" />
      </TouchableOpacity>
    );
  };

  const renderMembers = () => {
    if (displayUsers.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={48} color="#444" />
          <Text style={styles.emptyStateText}>No members found</Text>
        </View>
      );
    }
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="people-outline" size={18} color="#c2a521" />
          <Text style={styles.cardTitle}>Members</Text>
        </View>
        {displayUsers.map((u) => renderMemberItem(u))}
      </View>
    );
  };

  const renderMedia = () => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name="images-outline" size={18} color="#c2a521" />
        <Text style={styles.cardTitle}>Media</Text>
      </View>
      <View style={styles.mediaGrid}>
        {mediaItems.map((uri, index) => (
          <TouchableOpacity
            key={index}
            style={styles.mediaItem}
            onPress={() => {
              setSelectedMedia(uri);
              setModalVisible(true);
            }}
          >
            <Image source={{ uri }} style={styles.mediaThumbnail} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderFiles = () => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name="folder-outline" size={18} color="#c2a521" />
        <Text style={styles.cardTitle}>Files</Text>
      </View>
      {filesItems.map((file) => (
        <View key={file.id} style={styles.fileItem}>
          <View style={styles.fileIconContainer}>
            <Ionicons name={getFileIcon(file.icon)} size={22} color="#ffffff" />
          </View>
          <View style={styles.fileInfo}>
            <Text style={styles.fileName} numberOfLines={1}>
              {file.name}
            </Text>
            <Text style={styles.fileSize}>{file.size}</Text>
          </View>
          <TouchableOpacity onPress={() => handleShare(file.name)}>
            <Ionicons name="share-outline" size={20} color="#888" />
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );

  const renderLinks = () => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name="link-outline" size={18} color="#c2a521" />
        <Text style={styles.cardTitle}>Links</Text>
      </View>
      {linksItems.map((link) => (
        <TouchableOpacity
          key={link.id}
          style={styles.linkItem}
          onPress={() => handleOpenLink(link.url)}
        >
          <View style={styles.linkIconContainer}>
            <Ionicons name="link" size={18} color="#ffffff" />
          </View>
          <View style={styles.linkInfo}>
            <Text style={styles.linkTitle} numberOfLines={1}>
              {link.title}
            </Text>
            <Text style={styles.linkDescription} numberOfLines={1}>
              {link.description}
            </Text>
          </View>
          <TouchableOpacity onPress={() => handleShare(link.url)}>
            <Ionicons name="share-outline" size={20} color="#888" />
          </TouchableOpacity>
        </TouchableOpacity>
      ))}
    </View>
  );

  const getFileIcon = (icon: string) => {
    const map: { [k: string]: any } = {
      'document-text': 'document-text-outline',
      image: 'image-outline',
      document: 'document-outline',
      videocam: 'videocam-outline',
    };
    return map[icon] || 'document-outline';
  };

  const handleShare = async (content: string) => {
    try {
      await Share.share({ message: content, title: 'Share' });
    } catch (e) {
      console.error('Error sharing:', e);
    }
  };

  const handleOpenLink = async (url: string) => {
    try {
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) await Linking.openURL(url);
      else Alert.alert('Error', 'Cannot open this link');
    } catch (e) {
      console.error('Error opening link:', e);
    }
  };

  const renderPersonalInfoCard = () => {
    if (type !== 'personal_chat' || !user) return null;
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="person-outline" size={18} color="#c2a521" />
          <Text style={styles.cardTitle}>Profile</Text>
        </View>
        {user.email && (
          <View style={styles.infoRow}>
            <View style={styles.infoIcon}>
              <Ionicons name="mail-outline" size={18} color="#c2a521" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {user.email}
              </Text>
            </View>
          </View>
        )}
        {user.is_private && (
          <View style={styles.privateBox}>
            <Ionicons name="lock-closed-outline" size={16} color="#e5484d" />
            <Text style={styles.privateText}>Private profile — limited info visible</Text>
          </View>
        )}
      </View>
    );
  };

  const renderContent = () => {
    if (type === 'personal_chat') {
      return (
        <>
          {renderPersonalInfoCard()}
          {activeTab === 'media' && renderMedia()}
          {activeTab === 'files' && renderFiles()}
          {activeTab === 'links' && renderLinks()}
        </>
      );
    }
    switch (activeTab) {
      case 'members':
        return renderMembers();
      case 'media':
        return renderMedia();
      case 'files':
        return renderFiles();
      case 'links':
        return renderLinks();
      default:
        return null;
    }
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => {
        return g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5;
      },
      onMoveShouldSetPanResponderCapture: (_, g) => {
        return g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5;
      },
      onPanResponderMove: (_, g) => {
        const dy = Math.max(0, Math.min(g.dy, OVERSCROLL_RANGE));
        overscrollY.setValue(dy);
      },
      onPanResponderRelease: (_, g) => {
        Animated.timing(overscrollY, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.timing(overscrollY, {
          toValue: 0,
          duration: 240,
          useNativeDriver: false,
        }).start();
      },
    })
  ).current;

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />

        {renderTopBar()}

        <View style={{ flex: 1 }} {...panResponder.panHandlers}>
          <Animated.ScrollView
            style={styles.scrollView}
            scrollEventThrottle={16}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: false }
            )}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            bounces={false}
            overScrollMode="never"
          >
            {renderHero()}
            <Animated.View
              style={{
                opacity: contentOpacity,
                transform: [{ translateY: contentShift }],
              }}
            >
              {renderStats()}
              {renderActions()}
              {renderTabs()}
              {renderContent()}
            </Animated.View>
          </Animated.ScrollView>

          {renderExpandedCard()}
        </View>

        <Modal
          visible={modalVisible}
          transparent
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={StyleSheet.absoluteFill}>
            <BlurView
              style={StyleSheet.absoluteFill}
              blurType="dark"
              blurAmount={20}
              pointerEvents="none"
            />
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => setModalVisible(false)}
            />
            {selectedMedia && (
              <Image
                source={{ uri: selectedMedia }}
                style={styles.modalImage}
                resizeMode="contain"
                pointerEvents="none"
              />
            )}
            <TouchableOpacity
              style={styles.modalClose}
              onPress={() => setModalVisible(false)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="close" size={26} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </Modal>

        <AvatarViewer
          visible={avatarViewerVisible}
          avatars={avatarUrls.map((uri) => ({ uri, name: headerInfo.name }))}
          initialIndex={avatarViewerIndex}
          onClose={() => setAvatarViewerVisible(false)}
        />
      </SafeAreaView>
    </Modal>
  );
}

function AvatarViewer({
  visible,
  avatars,
  initialIndex,
  onClose,
}: {
  visible: boolean;
  avatars: { uri: string | null; name: string }[];
  initialIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setIndex(initialIndex);
      Animated.timing(opacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, initialIndex, opacity]);

  const close = () => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => onClose());
  };

  const goTo = (dir: 1 | -1) => {
    const next = index + dir;
    if (next < 0 || next >= avatars.length) return;
    Animated.timing(translateX, {
      toValue: -dir * SCREEN_WIDTH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setIndex(next);
      translateX.setValue(dir * SCREEN_WIDTH);
      Animated.spring(translateX, {
        toValue: 0,
        useNativeDriver: true,
        speed: 20,
        bounciness: 4,
      }).start();
    });
  };

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => translateX.setValue(g.dx),
      onPanResponderRelease: (_, g) => {
        if (Math.abs(g.dx) > SCREEN_WIDTH * 0.25) {
          goTo(g.dx < 0 ? 1 : -1);
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            speed: 20,
          }).start();
        }
      },
    })
  ).current;

  if (!visible) return null;

  const cur = avatars[index];
  if (!cur) return null;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity }]}>
      <BlurView style={StyleSheet.absoluteFill} blurType="dark" blurAmount={30} />
      <TouchableOpacity style={StyleSheet.absoluteFill} onPress={close} activeOpacity={1}>
        <View style={styles.avatarViewerCenter}>
          <Animated.View
            {...pan.panHandlers}
            style={{ transform: [{ translateX }], alignItems: 'center' }}
          >
            <Image
              source={{ uri: cur.uri! }}
              style={styles.avatarViewerImage}
              resizeMode="contain"
            />
            <Text style={styles.avatarViewerName}>{cur.name}</Text>
          </Animated.View>
        </View>

        {avatars.length > 1 && (
          <>
            <TouchableOpacity
              style={[styles.avatarViewerNav, { left: 12 }]}
              onPress={() => goTo(-1)}
              disabled={index === 0}
            >
              <Ionicons name="chevron-back" size={28} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.avatarViewerNav, { right: 12 }]}
              onPress={() => goTo(1)}
              disabled={index === avatars.length - 1}
            >
              <Ionicons name="chevron-forward" size={28} color="#fff" />
            </TouchableOpacity>
            <View style={styles.avatarViewerDots}>
              {avatars.map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.avatarViewerDot,
                    i === index && styles.avatarViewerDotActive,
                  ]}
                />
              ))}
            </View>
          </>
        )}
      </TouchableOpacity>
      <TouchableOpacity style={styles.avatarViewerClose} onPress={close}>
        <Ionicons name="close" size={26} color="#fff" />
      </TouchableOpacity>
    </Animated.View>
  );
}

function ActionButton({
  icon,
  label,
  onPress,
  variant = 'default',
}: {
  icon: any;
  label: string;
  onPress?: () => void;
  variant?: 'default' | 'danger' | 'primary';
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const tone =
    variant === 'danger'
      ? { bg: 'rgba(229,72,77,0.12)', border: 'rgba(229,72,77,0.3)', fg: '#e5484d' }
      : variant === 'primary'
      ? { bg: 'rgba(194,165,33,0.12)', border: 'rgba(194,165,33,0.3)', fg: '#c2a521' }
      : { bg: '#1b2029', border: 'rgba(255,255,255,0.08)', fg: '#ffffff' };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPressIn={() =>
        Animated.spring(scale, { toValue: 0.92, useNativeDriver: true, speed: 50 }).start()
      }
      onPressOut={() =>
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 50 }).start()
      }
      onPress={onPress}
      style={styles.actionItem}
    >
      <Animated.View
        style={[
          styles.actionIcon,
          { backgroundColor: tone.bg, borderColor: tone.border, transform: [{ scale }] },
        ]}
      >
        <Ionicons name={icon} size={20} color={tone.fg} />
      </Animated.View>
      <Text style={styles.actionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const CARD_PADDING = 20;
const MEDIA_GAP = 8;
const MEDIA_COLS = 3;
const MEDIA_CONTENT_WIDTH = SCREEN_WIDTH - 32 - CARD_PADDING * 2;
const MEDIA_ITEM_WIDTH = (MEDIA_CONTENT_WIDTH - MEDIA_GAP * (MEDIA_COLS - 1)) / MEDIA_COLS;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0c10' },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 40 },

  expandedCardWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 80,
    zIndex: 10,
  },
  expandedCard: {
    overflow: 'hidden',
    backgroundColor: '#14181f',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  expandedCardImage: {
    width: '100%',
    height: '100%',
  },
  expandedCardSlide: {
    width: EXPANDED_CARD_SIZE,
    height: EXPANDED_CARD_SIZE,
  },
  expandedDotsRow: {
    position: 'absolute',
    bottom: 24,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  expandedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  expandedDotActive: {
    backgroundColor: '#ffffff',
    width: 18,
  },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 2,
  },
  topBarCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  topBarTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
    textAlign: 'center',
    maxWidth: '100%',
  },
  topBarSubtitle: {
    color: '#8b8f9c',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
    letterSpacing: 0.2,
    textAlign: 'center',
    maxWidth: '100%',
  },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },

  hero: { alignItems: 'center', paddingVertical: 24 },
  avatarWrap: {
    width: AVATAR_RING,
    height: AVATAR_RING,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarRing: {
    width: AVATAR_RING,
    height: AVATAR_RING,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#14181f',
  },
  avatarInner: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    overflow: 'hidden',
    backgroundColor: '#1b2029',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  avatarInitial: { color: '#ffffff', fontSize: 44, fontWeight: '700' },
  onlineDot: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#4ecdc4',
    borderWidth: 3,
    borderColor: '#0a0c10',
  },
  heroAction: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#232936',
    borderWidth: 1,
    borderColor: 'rgba(194,165,33,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroName: {
    fontSize: 26,
    color: '#ffffff',
    fontWeight: '700',
    marginTop: 14,
    textAlign: 'center',
  },
  heroSubRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#5a5f6e', marginRight: 8 },
  dotOn: { backgroundColor: '#4ecdc4' },
  heroSub: { color: '#8b8f9c', fontSize: 13 },

  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#14181f',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 12,
  },
  statItem: { alignItems: 'center', flex: 1 },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginVertical: 4 },
  statValue: { fontSize: 20, color: '#ffffff', fontWeight: '700', letterSpacing: 0.5 },
  statLabel: {
    fontSize: 11,
    color: '#8b8f9c',
    letterSpacing: 0.8,
    marginTop: 4,
    textTransform: 'uppercase',
  },

  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    marginBottom: 12,
    backgroundColor: '#14181f',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  actionItem: { alignItems: 'center', gap: 6, minWidth: 60 },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 11,
    color: '#8b8f9c',
    fontWeight: '600',
    letterSpacing: 0.4,
  },

  tabsWrap: { marginBottom: 12 },
  tabsRow: { flexDirection: 'row' },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center' },
  tabText: {
    fontSize: 11,
    color: '#5a5f6e',
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  tabTextActive: { color: '#c2a521' },
  tabsTrack: {
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  tabsIndicator: {
    position: 'absolute',
    left: 0,
    height: 2,
    backgroundColor: '#c2a521',
    borderRadius: 1,
  },

  card: {
    backgroundColor: '#14181f',
    borderRadius: 20,
    padding: CARD_PADDING,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  cardTitle: {
    fontSize: 13,
    color: '#ffffff',
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },

  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 4,
  },
  memberAvatar: { width: 44, height: 44, borderRadius: 22, marginRight: 12 },
  memberAvatarPlaceholder: { backgroundColor: '#1b2029', justifyContent: 'center', alignItems: 'center' },
  memberAvatarText: { color: '#ffffff', fontSize: 18, fontWeight: '600' },
  memberInfo: { flex: 1 },
  memberNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  memberName: { color: '#ffffff', fontSize: 15, fontWeight: '500' },
  memberStatus: { color: '#8b8f9c', fontSize: 12, marginTop: 1 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 4,
    marginRight: 8,
  },
  roleDot: { width: 6, height: 6, borderRadius: 3 },
  roleText: { fontSize: 10, fontWeight: '600' },
  adminBadge: { backgroundColor: '#c2a521', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  adminBadgeText: { color: '#0a0c10', fontSize: 10, fontWeight: '700' },
  onlineIndicator: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4ecdc4' },

  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  mediaItem: {
    width: MEDIA_ITEM_WIDTH,
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#1b2029',
    marginRight: MEDIA_GAP,
    marginBottom: MEDIA_GAP,
  },
  mediaThumbnail: { width: '100%', height: '100%' },

  fileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  fileIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#1b2029',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  fileInfo: { flex: 1, marginRight: 8 },
  fileName: { color: '#ffffff', fontSize: 14, fontWeight: '500' },
  fileSize: { color: '#8b8f9c', fontSize: 12, marginTop: 1 },

  linkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  linkIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#1b2029',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  linkInfo: { flex: 1, marginRight: 8 },
  linkTitle: { color: '#ffffff', fontSize: 14, fontWeight: '500' },
  linkDescription: { color: '#8b8f9c', fontSize: 12, marginTop: 1 },

  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(194,165,33,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(194,165,33,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  infoLabel: {
    fontSize: 11,
    color: '#8b8f9c',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  infoValue: { fontSize: 15, color: '#ffffff', fontWeight: '500', marginTop: 2 },
  privateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    padding: 12,
    backgroundColor: 'rgba(229,72,77,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(229,72,77,0.3)',
    borderRadius: 12,
  },
  privateText: { color: '#e5484d', fontSize: 12, flex: 1 },

  modalClose: {
    position: 'absolute',
    top: 40,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#232936',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
    elevation: 20,
  },
  modalImage: {
    position: 'absolute',
    top: '15%',
    left: SCREEN_WIDTH * 0.06,
    width: SCREEN_WIDTH * 0.88,
    height: SCREEN_HEIGHT * 0.7,
    borderRadius: 16,
  },

  avatarViewerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarViewerImage: {
    width: SCREEN_WIDTH * 0.8,
    height: SCREEN_WIDTH * 0.8,
    borderRadius: 24,
  },
  avatarViewerName: {
    marginTop: 16,
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
  },
  avatarViewerNav: {
    position: 'absolute',
    top: '50%',
    marginTop: -24,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(35,41,54,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  avatarViewerDots: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  avatarViewerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  avatarViewerDotActive: { backgroundColor: '#c2a521', width: 18 },
  avatarViewerClose: {
    position: 'absolute',
    top: 40,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#232936',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyState: { padding: 40, alignItems: 'center', justifyContent: 'center' },
  emptyStateText: {
    color: '#8b8f9c',
    fontSize: 14,
    marginTop: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
