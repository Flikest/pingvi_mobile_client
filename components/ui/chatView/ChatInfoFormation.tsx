// ChatInfoFormation.tsx
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from '@react-native-community/blur';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  Linking,
  Modal,
  Pressable,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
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
  selectedUser?: PersonalChat | null;
  onSelectUser?: (user: PersonalChat | null) => void;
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
    selectedUser,
    onSelectUser,
  } = props;

  const insets = useSafeAreaInsets();

  // ---- Reanimated shared values ----
  const scrollY = useSharedValue(0);
  // 0 = аватарка-круг, 1 = раскрытая картинка на весь hero
  const expandProgress = useSharedValue(0);

  // Позиции в координатах окна (shared, чтобы читать в worklet)
  const avatarLayoutSV = useSharedValue({
    x: 0,
    y: 0,
    w: AVATAR_SIZE,
    h: AVATAR_SIZE,
  });
  const heroLayoutSV = useSharedValue({
    x: 0,
    y: 0,
    w: SCREEN_WIDTH - 32,
    h: 240,
  });

  // ---- React state ----
  const [isExpanded, setIsExpanded] = useState(false);
  const [overscrollIndex, setOverscrollIndex] = useState(0);
  const [selectedMedia, setSelectedMedia] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>(
    type === 'personal_chat' ? 'media' : 'members'
  );
  const [displayUsers, setDisplayUsers] = useState<DisplayUser[]>([]);
  const [user, setUser] = useState<User>();
  const [internalSelectedUser, setInternalSelectedUser] = useState<PersonalChat | null>(null);
  const expandedScrollRef = useRef<any>(null);

  const activeSelectedUser =
    selectedUser !== undefined ? selectedUser : internalSelectedUser;

  const handleSelectUser = useCallback(
    (u: PersonalChat | null) => {
      if (onSelectUser) {
        onSelectUser(u);
      } else {
        setInternalSelectedUser(u);
      }
    },
    [onSelectUser]
  );

  // Позиции в координатах окна (state, для рендера картинок)
  const [avatarLayout, setAvatarLayout] = useState({
    x: SCREEN_WIDTH / 2 - AVATAR_SIZE / 2,
    y: 200,
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
  });
  const [heroLayout, setHeroLayout] = useState({
    x: 16,
    y: 0,
    width: SCREEN_WIDTH - 32,
    height: 240,
  });

  const avatarViewRef = useRef<View>(null);
  const heroViewRef = useRef<View>(null);
  // Сброс при закрытии
  useEffect(() => {
    if (!visible) {
      expandProgress.value = 0;
      setIsExpanded(false);
      setOverscrollIndex(0);
      scrollY.value = 0;
      handleSelectUser(null);
    }
  }, [visible, expandProgress, scrollY, handleSelectUser]);

  // Анимация появления контента
  const contentOpacity = useSharedValue(0);
  const contentShift = useSharedValue(20);
  useEffect(() => {
  if (!visible) return;
    contentOpacity.value = 0;
    contentShift.value = 20;
    contentOpacity.value = withTiming(1, { duration: 350 });
    contentShift.value = withSpring(0, { damping: 16, stiffness: 180 });
  }, [visible, activeTab, contentOpacity, contentShift]);


  // ---- Stores ----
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

  // ---- Моковые данные ----
  const mediaItems = [
    'https://picsum.photos',
    'https://picsum.photos',
    'https://picsum.photos',
    'https://picsum.photos',
    'https://picsum.photos',
    'https://picsum.photos',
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
      } else setDisplayUsers([]);
      return;
    }
    if (type === 'channel' || type === 'group') {
      const arr: DisplayUser[] = [];
      members.forEach((member) => {
        const userInfo = getUserInfo(member.user_id);
        const presences = userPresences.get(member.user_id)?.is_online
          ? 'online'
          : userPresences.get(member.user_id)?.last_seen;
        const base: DisplayUser = {
          id: member.user_id,
          name: userInfo.name,
          avatar: userInfo.avatar,
          is_muted: member.is_muted,
          last_time_entered: presences,
        };
        if ('role_id' in member) {
          const cm = member as ChannelMember;
          arr.push({ ...base, name: cm.nickname || userInfo.name, role_id: cm.role_id ?? undefined });
        } else {
          arr.push({ ...base, is_admin: (member as GroupMember).is_admin });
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
      const fromOther = toArray(u?.avatar);
      if (fromOther.length > 0) return fromOther;
      const fromUser = toArray((user as any)?.avatar || (user as any)?.avatar_links);
      if (fromUser.length > 0) return fromUser;
      return toArray((community as any)?.avatar || (community as any)?.avatar_links);
    }
    if (type === 'group') return toArray((community as Group).avatar_links);
    return toArray((community as Channel).icon_urls);
  }, [type, community, otherUser, user]);

  const headerInfo = useMemo(() => {
    const firstAvatar = avatarUrls[0] || null;
    if (type === 'personal_chat') {
      const u = otherUser as PersonalChat;
      return {
        name: u?.name || 'User',
        avatar: firstAvatar,
        subtitle: u?.createdAt ? `Last seen ${formatMessageTime(u.createdAt)}` : 'Online',
        isOnline: true,
      };
    }
    const c = community as any;
    return {
      name: c.name || (type === 'group' ? 'Group' : 'Channel'),
      avatar: firstAvatar,
      subtitle: `${displayUsers.length} members • ${onlineCount} online`,
      isOnline: onlineCount > 0,
    };
  }, [type, community, otherUser, avatarUrls, displayUsers.length, onlineCount]);

  const effectiveAvatars = useMemo<string[]>(() => {
    if (avatarUrls.length > 0) return avatarUrls;
    if (headerInfo.avatar) return [headerInfo.avatar];
    return [];
  }, [avatarUrls, headerInfo.avatar]);
  // ---- Замер позиций hero и аватарки ----
  const measureLayouts = useCallback(() => {
    requestAnimationFrame(() => {
      avatarViewRef.current?.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          setAvatarLayout({ x, y, width, height });
          avatarLayoutSV.value = { x, y, w: width, h: height };
        }
      });
      heroViewRef.current?.measureInWindow((x, y, width, height) => {
        if (width > 0 && height > 0) {
          setHeroLayout({ x, y, width, height });
          heroLayoutSV.value = { x, y, w: width, h: height };
        }
      });
    });
  }, [avatarLayoutSV, heroLayoutSV]);

  useEffect(() => {
    if (visible) {
      const t1 = setTimeout(measureLayouts, 50);
      const t2 = setTimeout(measureLayouts, 250);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [visible, measureLayouts]);

  // ============================================================
  // ОТКРЫТИЕ / ЗАКРЫТИЕ
  // ============================================================

  const closeExpanded = useCallback(() => {
    setIsExpanded(false);
    expandProgress.value = withTiming(0, {
      duration: 280,
      easing: Easing.out(Easing.cubic),
    });
  }, [expandProgress]);

  const openExpanded = useCallback(() => {
    measureLayouts();
    setIsExpanded(true);
    expandProgress.value = withSpring(1, { damping: 20, stiffness: 200 });
  }, [expandProgress, measureLayouts]);

  // ============================================================
  // АНИМИРОВАННЫЕ СТИЛИ
  // ============================================================

  const heroAvatarStyle = useAnimatedStyle(() => {
    const scaleByScroll = interpolate(
      scrollY.value,
      [HEADER_COLLAPSE_START, HEADER_COLLAPSE_END],
      [1, 0.62],
      Extrapolation.CLAMP
    );
    return { transform: [{ scale: scaleByScroll }] };
  });

  // Круг исчезает при раскрытии — его замещает картинка
  const heroAvatarOpacityStyle = useAnimatedStyle(() => {
    const op = interpolate(expandProgress.value, [0, 0.15], [1, 0], Extrapolation.CLAMP);
    return { opacity: op };
  });

  const heroTextStyle = useAnimatedStyle(() => {
    const op = interpolate(scrollY.value, [0, 60, 120], [1, 0.6, 0], Extrapolation.CLAMP);
    const shift = interpolate(scrollY.value, [0, 120], [0, -20], Extrapolation.CLAMP);
    return {
      opacity: op,
      transform: [{ translateY: shift }],
    };
  });

  const topBarStyle = useAnimatedStyle(() => {
    const bg = interpolate(scrollY.value, [0, 40], [0, 1], Extrapolation.CLAMP);
    return {
      backgroundColor: `rgba(20,24,31,${bg})`,
      borderBottomColor: `rgba(255,255,255,${bg * 0.06})`,
    };
  });

  // Картинка: из кружка (в координатах hero) → на весь hero
  const expandedCardStyle = useAnimatedStyle(() => {
    const p = expandProgress.value;
    const a = avatarLayoutSV.value;
    const hl = heroLayoutSV.value;

    const startX = a.x - hl.x;
    const startY = a.y - hl.y;
    const startW = a.w;
    const startH = a.h;

    const x = interpolate(p, [0, 1], [startX, 0], Extrapolation.CLAMP);
    const y = interpolate(p, [0, 1], [startY, 0], Extrapolation.CLAMP);
    const w = interpolate(p, [0, 1], [startW, hl.w], Extrapolation.CLAMP);
    const h = interpolate(p, [0, 1], [startH, hl.h], Extrapolation.CLAMP);
    const radius = interpolate(p, [0, 0.6, 1], [startW / 2, 20, 16], Extrapolation.CLAMP);
    const opacity = interpolate(p, [0, 0.02, 1], [0, 1, 1], Extrapolation.CLAMP);

    return {
      opacity,
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: radius,
      overflow: 'hidden',
      backgroundColor: '#14181f',
      zIndex: 20,
    };
  });

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ translateY: contentShift.value }],
  }));

  // ============================================================
  // РЕНДЕР
  // ============================================================

  const handleExpandedTap = (locationX: number) => {
    if (effectiveAvatars.length <= 1) return;
    const isLeft = locationX < heroLayout.width * 0.35;
    const nextIndex = isLeft
      ? Math.max(0, overscrollIndex - 1)
      : Math.min(effectiveAvatars.length - 1, overscrollIndex + 1);
    if (nextIndex !== overscrollIndex) {
      setOverscrollIndex(nextIndex);
      expandedScrollRef.current?.scrollTo({
        x: nextIndex * heroLayout.width,
        animated: true,
      });
    }
  };
  // Header не меняется: всегда arrow-back → onClose
  const renderTopBar = () => (
    <Animated.View style={[styles.topBar, { paddingTop: insets.top + 8 }, topBarStyle]}>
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
    if (effectiveAvatars.length === 0) return null;

    return (
      <Animated.View
        style={[styles.expandedCard, expandedCardStyle]}
        pointerEvents={isExpanded ? 'auto' : 'none'}
      >
        {effectiveAvatars.length > 1 && (
          <View style={styles.tgStoriesBars} pointerEvents="none">
            {effectiveAvatars.map((_, i) => (
              <View
                key={i}
                style={[styles.tgStoryBar, i === overscrollIndex && styles.tgStoryBarActive]}
              />
            ))}
          </View>
        )}

        <TouchableOpacity
          onPress={closeExpanded}
          style={[
            styles.collapseAvatarBtn,
            effectiveAvatars.length > 1 && { top: 22 },
          ]}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.8}
        >
          <Ionicons name="contract-outline" size={18} color="#ffffff" />
        </TouchableOpacity>

        <Animated.ScrollView
          ref={expandedScrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onMomentumScrollEnd={(e) => {
            const i = Math.round(e.nativeEvent.contentOffset.x / heroLayout.width);
            setOverscrollIndex(Math.max(0, Math.min(i, effectiveAvatars.length - 1)));
          }}
        >
          {effectiveAvatars.map((uri, i) => (
            <TouchableOpacity
              key={`${uri}-${i}`}
              activeOpacity={1}
              onPress={(e) => handleExpandedTap(e.nativeEvent.locationX)}
            >
              <Image
                source={{ uri }}
                style={{ width: heroLayout.width, height: heroLayout.height }}
                resizeMode="cover"
              />
            </TouchableOpacity>
          ))}
        </Animated.ScrollView>
      </Animated.View>
    );
  };

  const renderHero = () => (
    <View
      ref={heroViewRef as any}
      style={styles.hero}
      onLayout={measureLayouts}
    >
      {/* Круг — исчезает при раскрытии */}
      <Animated.View style={[styles.heroAvatarWrap, heroAvatarOpacityStyle]}>
        <Pressable
          ref={avatarViewRef as any}
          onPress={openExpanded}
          onLayout={measureLayouts}
          style={{ alignItems: 'center' }}
        >
          <Animated.View style={heroAvatarStyle}>
            <View style={styles.avatarWrap}>
              <View
                style={[
                  styles.avatarRing,
                  {
                    borderColor: headerInfo.isOnline
                      ? 'rgba(78,205,196,0.3)'
                      : 'rgba(194,165,33,0.3)',
                  },
                ]}
              >
                <View style={styles.avatarInner}>
                  {headerInfo.avatar ? (
                    <Image source={{ uri: headerInfo.avatar }} style={styles.avatarImage} />
                  ) : (
                    <Text style={styles.avatarInitial}>
                      {headerInfo.name.charAt(0).toUpperCase()}
                    </Text>
                  )}
                </View>
              </View>
              {headerInfo.isOnline && <View style={styles.onlineDot} />}
            </View>
          </Animated.View>
        </Pressable>
      </Animated.View>
      {/* Картинка — под текстом */}
      {renderExpandedCard()}

      {/* Текст — поверх картинки, внизу hero */}
      <Animated.View style={[styles.heroTextBlock, heroTextStyle]}>
        <Text style={styles.heroName}>{headerInfo.name}</Text>
        <View style={styles.heroSubRow}>
          <View style={[styles.dot, headerInfo.isOnline && styles.dotOn]} />
          <Text style={styles.heroSub}>{headerInfo.subtitle}</Text>
        </View>
      </Animated.View>
    </View>
  );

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
    const viewChatAction = onGoToChat
      ? [
          {
            icon: 'chatbubble-ellipses-outline',
            label: 'View Chat',
            onPress: onGoToChat,
            variant: 'primary' as const,
          },
        ]
      : [];
    const actions =
      type === 'personal_chat'
        ? [
            ...viewChatAction,
            {
              icon: 'trash-outline',
              label: 'Clear',
              onPress: onClearHistory,
              variant: 'danger' as const,
            },
          ]
        : [
            ...viewChatAction,
            { icon: 'notifications-off-outline', label: 'Mute', onPress: onMute },
            { icon: 'create-outline', label: 'Edit', onPress: onEdit },
            {
              icon: 'trash-outline',
              label: 'Clear',
              onPress: onClearHistory,
              variant: 'danger' as const,
            },
            { icon: 'exit-outline', label: 'Leave', onPress: onLeave, variant: 'danger' as const },
          ];
    const visibleActions = actions.filter((a) => a.onPress);
    if (visibleActions.length === 0) return null;
    return (
      <View style={styles.actionsRow}>
        {visibleActions.map((a, i) => (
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
    const indicatorStyle = {
      width: tabWidth,
      transform: [{ translateX: index * tabWidth }],
    };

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
          <Animated.View style={[styles.tabsIndicator, indicatorStyle]} />
        </View>
      </View>
    );
  };

  const getUserRoleDisplay = (userId: string) => {
    if (type === 'personal_chat') return null;
    const role = getMemberRole(userId);
    if (!role) return null;
    return { name: role.name || 'Member', color: role.color || '#888' };
  };

  const handleUserPress = (u: DisplayUser) => {
    if (onUserPress) {
      onUserPress(u.id);
      return;
    }

    const personalChatObj = {
      id: u.id,
      user_id: u.id,
      name: u.name,
      avatar: u.avatar ? [u.avatar] : [],
      createdAt:
        u.last_time_entered && u.last_time_entered !== 'online'
          ? u.last_time_entered
          : undefined,
    } as unknown as PersonalChat;

    handleSelectUser(personalChatObj);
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
            <Text style={styles.memberAvatarText}>{u.name?.charAt(0)?.toUpperCase() || '?'}</Text>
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

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={isExpanded ? closeExpanded : onClose}
      statusBarTranslucent
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={styles.container}>
          <StatusBar barStyle="light-content" />

          {renderTopBar()}

          <View style={{ flex: 1 }}>
            <Animated.ScrollView
              style={styles.scrollView}
              scrollEventThrottle={16}
              onScroll={scrollHandler}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollContent}
              bounces={false}
              overScrollMode="never"
            >
              {renderHero()}
              <Animated.View style={contentStyle}>
                {renderStats()}
                {renderActions()}
                {renderTabs()}
                {renderContent()}
              </Animated.View>
            </Animated.ScrollView>
          </View>

          {/* Просмотр медиа */}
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
                <View style={styles.modalImage} pointerEvents="none">
                  <Image
                    source={{ uri: selectedMedia }}
                    style={{ width: '100%', height: '100%', borderRadius: 16 }}
                    resizeMode="contain"
                  />
                </View>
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

          {/* Вложенный профиль выбранного участника */}
          {activeSelectedUser && (
            <ChatInfoFormation
              visible={!!activeSelectedUser}
              type="personal_chat"
              community={activeSelectedUser}
              otherUser={activeSelectedUser}
              isInteractUsers={false}
              onClose={() => handleSelectUser(null)}
              onGoToChat={
                onGoToChat
                  ? () => {
                      handleSelectUser(null);
                      onGoToChat();
                    }
                  : undefined
              }
            />
          )}
        </View>
      </GestureHandlerRootView>
    </Modal>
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
  const scale = useSharedValue(1);
  const tone =
    variant === 'danger'
      ? { bg: 'rgba(229,72,77,0.12)', border: 'rgba(229,72,77,0.3)', fg: '#e5484d' }
      : variant === 'primary'
      ? { bg: 'rgba(194,165,33,0.12)', border: 'rgba(194,165,33,0.3)', fg: '#c2a521' }
      : { bg: '#1b2029', border: 'rgba(255,255,255,0.08)', fg: '#ffffff' };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPressIn={() => (scale.value = withSpring(0.92, { damping: 15, stiffness: 300 }))}
      onPressOut={() => (scale.value = withSpring(1, { damping: 15, stiffness: 300 }))}
      onPress={onPress}
      style={styles.actionItem}
    >
      <Animated.View
        style={[
          styles.actionIcon,
          { backgroundColor: tone.bg, borderColor: tone.border },
          animatedStyle,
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

  // Картинка, замещающая hero
  expandedCard: {
    position: 'absolute',
    overflow: 'hidden',
    backgroundColor: '#14181f',
    zIndex: 20,
  },
  collapseAvatarBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(20, 24, 31, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25,
  },
  tgStoriesBars: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 10,
    flexDirection: 'row',
    gap: 4,
    zIndex: 15,
  },
  tgStoryBar: {
    flex: 1,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  tgStoryBarActive: { backgroundColor: '#ffffff' },

  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 40,
    position: 'relative',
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

  hero: {
    alignItems: 'center',
    paddingVertical: 24,
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 20,
  },
  heroAvatarWrap: { alignItems: 'center' },
  heroTextBlock: { alignItems: 'center', zIndex: 30 },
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
    borderRadius: AVATAR_RING / 2,
  },
  avatarInner: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    overflow: 'hidden',
    backgroundColor: '#1b2029',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: AVATAR_SIZE / 2,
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
  actionLabel: { fontSize: 11, color: '#8b8f9c', fontWeight: '600', letterSpacing: 0.4 },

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
  memberAvatarPlaceholder: {
    backgroundColor: '#1b2029',
    justifyContent: 'center',
    alignItems: 'center',
  },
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

  mediaGrid: { flexDirection: 'row', flexWrap: 'wrap' },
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
  infoLabel: { fontSize: 11, color: '#8b8f9c', letterSpacing: 1, textTransform: 'uppercase' },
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
  emptyState: { padding: 40, alignItems: 'center', justifyContent: 'center' },
  emptyStateText: {
    color: '#8b8f9c',
    fontSize: 14,
    marginTop: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
