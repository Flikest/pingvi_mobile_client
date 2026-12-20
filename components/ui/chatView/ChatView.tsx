import { GetChannelMembers, joinChannel, leaveFromChannel } from '@/api/channels';
import { getAllDirectories } from '@/api/directory';
import { getAllGroupMembers, joinGroup, leaveGroup } from '@/api/groups';
import { getAllReactionsFromChat } from '@/api/reactions';
import { getAllRoles } from '@/api/roles';
import { useMessengerWebSocket } from '@/context/WebSocketMessengerContext';
import { Channel, ChannelMember } from '@/dto/channels';
import { Directory } from "@/dto/directories";
import { Group, GroupMember } from '@/dto/group';
import { Message } from '@/dto/messages';
import { PersonalChat } from '@/dto/personalChat';
import { Role } from "@/dto/roles";
import { Topic } from '@/dto/topics';
import { useChatDatabase } from '@/hooks/useChatDatabase';
import { useMessengerSubscription } from '@/hooks/useMessengerSubscription';
import { usePendingAck } from '@/hooks/usePendingAck';
import { useMediaStore } from '@/store/useMediaStore';
import { Ionicons } from '@expo/vector-icons';
import Clipboard from '@react-native-clipboard/clipboard';
import { useFocusEffect } from '@react-navigation/native';
import dayjs from "dayjs";
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    Alert,
    Animated,
    BackHandler,
    Easing,
    FlatList,
    KeyboardAvoidingView,
    NativeScrollEvent,
    NativeSyntheticEvent,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View
} from "react-native";
import ReanimatedSwipeable, {
    SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChannelMembers } from "../../../store/useChannelMembers";
import { LocalReaction, useReactionsInChat } from "../../../store/useReactions";
import { SharedChartEntry, useSharedChartStore } from "../../../store/useSharedChartStore";
import { useUsersInChat } from "../../../store/useUsersInChat";
import { parseMessageBlocks } from "../../../utils/parseMessageBlocks";
import { ChannelSettings } from '../modals/ChannelSettings';
import { GroupSettings } from "../modals/groupSettings";
import { MessageInfoPopup } from "../modals/MessageInfo";
import { ChatInfoFormation } from "./ChatInfoFormation";
import { ChatMessagesSkeleton } from './ChatMessagesSkeleton';
import { DateSeparator } from "./DateSeparator";
import { HeaderFormation } from "./HeaderFormation";
import { Block, InputFormation } from "./InputFormation";
import { MessageItem } from "./MessageItem";
import { TopicsDrawer } from "./TopicsDrawer";
import { blockType } from "./types";

const DRAWER_WIDTH_RATIO = 0.8;
const HEADER_HEIGHT = 80;
const SYSTEM_SENDER_ID = "00000000-0000-0000-0000-000000000000";

const OPTIMISTIC_MATCH_WINDOW_MS = 30_000;

type LocalMessage = Message & {
    _pending?: boolean;
    _failed?: boolean;
    _tempId?: string;
};

type ListItem =
    | { type: 'message'; key: string; msg: LocalMessage }
    | { type: 'date'; key: string; date: string };

type PopupAnchor = { x: number; y: number; width: number; height: number };

type PendingMeta = { sentAt: number; chatId: string };

const toMs = (v: string | number | undefined | null): number => {
    if (v === undefined || v === null || v === '') return NaN;
    const n = Number(v);
    if (Number.isFinite(n)) return n < 1e12 ? n * 1000 : n;
    const d = dayjs(v as string);
    return d.isValid() ? d.valueOf() : NaN;
};

/**
 * Дефолтный топик канала: сначала "general" (text), иначе первый попавшийся.
 * Для не-каналов возвращает null.
 */
const resolveDefaultTopicId = (
    community: PersonalChat | Channel | Group | undefined,
    type: 'personal_chat' | 'group' | 'channel',
): string | null => {
    if (type !== 'channel' || !community) return null;
    const list: Topic[] = (community as Channel).topics ?? [];
    if (list.length === 0) return null;
    const general = list.find(t => t.topic_type === 'text' && t.name === 'general');
    return general?.id ?? list[0]?.id ?? null;
};

export function ChatView(props: {
    type: 'personal_chat' | 'group' | 'channel';
    community: PersonalChat | Channel | Group;
    onBack: () => void;
}) {
    const insets = useSafeAreaInsets();
    const { width: SCREEN_WIDTH } = useWindowDimensions();
    const DRAWER_WIDTH = SCREEN_WIDTH * DRAWER_WIDTH_RATIO;

    const { isReady, sendData } = useMessengerWebSocket();
    const { track, ack } = usePendingAck(10000);

    // ---- Топики и директории канала берём из props.community (приходят из GetStartMyChats) ----
    const channelCommunity = props.type === 'channel'
        ? (props.community as Channel & { directorys?: Directory[] })
        : null;

    const [topics, setTopics] = useState<Topic[]>(
        props.type === 'channel' ? ((props.community as Channel).topics ?? []) : [],
    );
    const [directorys, setDirectorys] = useState<Directory[]>(
        channelCommunity?.directorys ?? [],
    );

    const [isPopupVisible, setIsPopupVisible] = useState<boolean>(false);
    const opacity = useSharedValue(0);

    const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
    const overlayAnim = useRef(new Animated.Value(0)).current;

    const [replyMessage, setReplyMessage] = useState<Message | null>(null);
    const [replyRoleColor, setReplyRoleColor] = useState<string | null>(null);

    const [isAtBottom, setIsAtBottom] = useState(true);
    const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);

    // ВАЖНО: selectedTopicId инициализируется синхронно дефолтным топиком,
    // чтобы activeChatId был стабилен с первого рендера и не было двойной загрузки.
    const [selectedTopicId, setSelectedTopicId] = useState<string | null>(() =>
        resolveDefaultTopicId(props.community, props.type)
    );
    const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);
    const [currentTopic, setCurrentTopic] = useState<Topic | null>(null);

    const [popupAnchor, setPopupAnchor] = useState<PopupAnchor>({ x: 0, y: 0, width: 0, height: 0 });
    const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);

    const [editMessageData, setEditMessageData] = useState<{
        id: string;
        blocks: Block[];
    } | null>(null);

    const [chatInfoVisable, setChatInfoVisable] = useState<boolean>(false);
    const [selectedUser, setSelectedUser] = useState<PersonalChat | null>(null);
    const [channelSettingsVisible, setChannelSettingsVisible] = useState<boolean>(false);
    const [groupSettingsVisible, setGroupSettingsVisible] = useState<boolean>(false);
    const [onlineCountFromChat] = useState<number>(1);

    const swipeableRefs = useRef<Map<string, SwipeableMethods>>(new Map());
    const messageViewRefs = useRef<Map<string, View>>(new Map());

    const initUsers = useUsersInChat((state) => state.initMembers);
    const usersInChat = useUsersInChat((state) => state.membersInChat);

    const initChannelMembers = useChannelMembers((state) => state.initChannelMembers);
    const membersInChat = useChannelMembers((state) => state.members);

    const initRoles = useChannelMembers((state) => state.initRoles);
    const rolesInChat = useChannelMembers((state) => state.roles);

    const initReactions = useReactionsInChat((state) => state.initReactions);
    const reactions = useReactionsInChat((state) => state.reactions);

    const flatListRef = useRef<FlatList<ListItem>>(null);
    const pendingScrollToTopRef = useRef(false);
    const scrollRafRef = useRef<number | null>(null);
    const listItemsRef = useRef<ListItem[]>([]);
    const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const scrollPositionRef = useRef<{
        scrollY: number;
        contentHeight: number;
        contentOffsetHeight: number;
        lastMessageId: string | null;
    } | null>(null);

    // Guard: не даём onEndReached/onStartReached срабатывать до первого измерения списка.
    const listReadyRef = useRef(false);

    const reactionsRef = useRef(reactions);

    const pendingMessagesRef = useRef<Map<string, PendingMeta>>(new Map());

    const activeChatId = selectedTopicId ||
        (props.community as { chat_id?: string }).chat_id ||
        props.community.id;
    const communityId = props.community.id;

    const lastReadMessageIdRef = useRef<string | null>(null);
    const lastReadTimestampRef = useRef<number>(0);

    const setChatFocused = useMediaStore((s) => s.setChatFocused);

    useFocusEffect(
        useCallback(() => {
            setChatFocused(true);
            return () => {
                setChatFocused(false);
            };
        }, [])
    );

    const rawChannelTopics = props.type === 'channel'
        ? (props.community as Channel).topics
        : undefined;
    const rawChannelDirectories = props.type === 'channel'
        ? (props.community as Channel & { directorys?: Directory[] }).directorys
        : undefined;

    useEffect(() => {
        if (props.type === 'channel') {
            setTopics(rawChannelTopics ?? []);
            setDirectorys(rawChannelDirectories ?? []);
        } else {
            setTopics((prev) => (prev.length === 0 ? prev : []));
            setDirectorys((prev) => (prev.length === 0 ? prev : []));
        }
    }, [props.type, props.community.id, rawChannelTopics, rawChannelDirectories]);

    useEffect(() => {
        if (props.type !== 'channel') return;

        let cancelled = false;

        const loadDirectories = async () => {
            if ((rawChannelDirectories?.length ?? 0) > 0) return;

            try {
                const dirs = await getAllDirectories(props.community.id);
                if (cancelled) return;
                if (Array.isArray(dirs) && dirs.length > 0) {
                    setDirectorys(dirs);
                }
            } catch (e) {
                console.error('[ChatView] getAllDirectories failed', e);
            }
        };

        void loadDirectories();

        return () => {
            cancelled = true;
        };
    }, [props.type, props.community.id, rawChannelDirectories?.length]);



    // ---- Сброс selectedTopicId при смене канала ----
    const prevCommunityIdRef = useRef(props.community.id);
    useEffect(() => {
        if (prevCommunityIdRef.current === props.community.id) return;
        prevCommunityIdRef.current = props.community.id;
        setSelectedTopicId(resolveDefaultTopicId(props.community, props.type));
    }, [props.community.id, props.type, props.community]);

    // ---- Fallback: если topics пришли позже, а выбор ещё не сделан ----
    useEffect(() => {
        if (props.type !== 'channel') return;
        if (selectedTopicId !== null) return;
        if (topics.length === 0) return;
        const def = resolveDefaultTopicId(props.community, props.type);
        if (def) setSelectedTopicId(def);
    }, [props.type, topics, selectedTopicId, props.community]);

    useEffect(() => { reactionsRef.current = reactions; }, [reactions]);

    useEffect(() => {
        lastReadMessageIdRef.current = null;
        lastReadTimestampRef.current = 0;
    }, [activeChatId]);

    const sendReadReceipt = useCallback((messageId: string, createdAt: string) => {
        if (!isReady || !activeChatId || !messageId) return;
        if (lastReadMessageIdRef.current === messageId) return;

        const msgTs = toMs(createdAt);
        if (Number.isFinite(msgTs) && msgTs < lastReadTimestampRef.current) return;

        lastReadMessageIdRef.current = messageId;
        if (Number.isFinite(msgTs)) {
            lastReadTimestampRef.current = msgTs;
        }

        sendData({
            operation: 'read',
            message: {
                id: messageId,
                chat_id: activeChatId,
                sender_id: '',
                message: '',
                is_my: true,
                is_system: false,
                reply_to_id: '',
                created_at: '',
                updated_at: '',
            },
            reaction: {
                id: '',
                chat_id: '',
                user_id: '',
                message_id: '',
                reaction: '',
                sended_at: '',
            },
            status: '',
            statuses: [],
        });
    }, [isReady, activeChatId, sendData]);

    const viewabilityConfig = useRef({
        itemVisiblePercentThreshold: 30,
        minimumViewTime: 200,
    }).current;

    const sendReadRef = useRef(sendReadReceipt);
    sendReadRef.current = sendReadReceipt;

    const onViewableItemsChanged = useRef(
        ({ viewableItems }: { viewableItems: { item: ListItem; isViewable: boolean }[] }) => {
            const visibleMessages = viewableItems
                .filter(({ item, isViewable }) => {
                    if (!isViewable || item.type !== 'message') return false;
                    const msg = item.msg;
                    return Boolean(msg.id) && !msg._pending && !msg._failed;
                })
                .map(({ item }) => (item as { type: 'message'; msg: LocalMessage }).msg);

            if (visibleMessages.length === 0) return;

            const latestMsg = visibleMessages.reduce((latest, current) =>
                toMs(current.created_at) > toMs(latest.created_at) ? current : latest
            );

            sendReadRef.current(latestMsg.id, latestMsg.created_at);
        }
    ).current;

    const {
        messages,
        setMessages,
        dbReady,
        loadMessages,
        appendMessage,
        updateMessage,
        deleteMessage,
        savePosition,
        loadPosition,
        clearChat,
        hasMore,
        isLoading,
        isInitialLoading,
        loadOlder,
        loadNewer,
    } = useChatDatabase(activeChatId);

    const messagesRef = useRef<LocalMessage[]>(messages);
    useEffect(() => { messagesRef.current = messages; }, [messages]);

    const sharedCharts = useSharedChartStore((state) => state.sharedCharts);

    const buildSharedChartMessage = useCallback((entry: SharedChartEntry): Message => ({
        id: entry.chart.id,
        chat_id: entry.chatId,
        sender_id: "",
        message: JSON.stringify([{
            type: blockType.InvestChart,
            message: entry.chart.data,
            chartType: entry.chart.chartType,
            symbol: entry.chart.symbol,
            timeframe: entry.chart.timeframe,
        }]),
        is_my: true,
        is_system: false,
        reply_to_id: "",
        created_at: entry.chart.createdAt,
        updated_at: "",
    }), []);

    const sharedChartMessages = useMemo(
        () => sharedCharts
            .filter((entry) => entry.chatId === communityId)
            .map(buildSharedChartMessage),
        [sharedCharts, communityId, buildSharedChartMessage],
    );

    const allMessages = useMemo<LocalMessage[]>(() => {
        if (sharedChartMessages.length === 0) return messages;
        const existingIds = new Set(messages.map((m) => m.id));
        const extra = sharedChartMessages.filter((m) => !existingIds.has(m.id));
        return extra.length > 0 ? [...extra, ...messages] : messages;
    }, [messages, sharedChartMessages]);

    const messagesById = useMemo(
        () => new Map(allMessages.map((m) => [m.id, m])),
        [allMessages],
    );

    const cancelReply = useCallback(() => {
        setReplyMessage(null);
        setReplyRoleColor(null);
    }, []);

    const closeDrawer = useCallback(() => {
        Animated.parallel([
            Animated.timing(drawerAnim, {
                toValue: -DRAWER_WIDTH - 50,
                duration: 250,
                useNativeDriver: true,
                easing: Easing.inOut(Easing.ease),
            }),
            Animated.timing(overlayAnim, {
                toValue: 0,
                duration: 250,
                useNativeDriver: true,
                easing: Easing.inOut(Easing.ease),
            }),
        ]).start(({ finished }) => {
            if (finished) {
                drawerAnim.setValue(-DRAWER_WIDTH - 50);
                setIsDrawerVisible(false);
            }
        });
    }, [DRAWER_WIDTH, drawerAnim, overlayAnim]);

    const closePopup = useCallback(() => {
        opacity.value = withTiming(0, { duration: 200 });
        setIsPopupVisible(false);
        setSelectedMessage(null);
    }, [opacity]);

    // Back: сбрасываем на дефолтный топик и выходим
    const handleBack = useCallback(() => {
        setSelectedTopicId(resolveDefaultTopicId(props.community, props.type));
        props.onBack();
    }, [props.community, props.type, props.onBack]);

    useEffect(() => {
        const backAction = (): boolean => {
            if (isDrawerVisible) { closeDrawer(); return true; }
            if (isPopupVisible) { closePopup(); return true; }
            if (replyMessage) { cancelReply(); return true; }
            handleBack();
            return true;
        };
        const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);
        return () => { backHandler.remove(); };
    }, [isDrawerVisible, isPopupVisible, replyMessage, closeDrawer, closePopup, cancelReply, handleBack]);

    useEffect(() => {
        return () => {
            if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        };
    }, []);

    const getRoleColor = useCallback((user_id: string): string => {
        const member = membersInChat.get(user_id);
        if (!member) return "#FFFFFF";
        const role_id = 'role_id' in member ? member.role_id : null;
        if (!role_id) return "#FFFFFF";
        return rolesInChat.get(role_id)?.color ?? "#FFFFFF";
    }, [membersInChat, rolesInChat]);

    const joinChat = async () => {
        if (props.type === "channel") {
            const response = await joinChannel(props.community.id)
            console.log(response)
        }
        if (props.type === "group") {
            const response = await joinGroup(props.community.id)
            console.log(response)
        }
        else {
            console.error("нельзя войти в это сообщество")
        }
    }

    const leaveChat = async () => {
        if (props.type === "channel") {
            await leaveFromChannel(props.community.id)
        }
        if (props.type === "group") {
            await leaveGroup(props.community.id)
        }
        else {
        }
    }

    const getUserNameByMessageId = (message_id: string): string => {
        const message = messagesById.get(message_id);
        if (!message) return "Unknown User";
        const user = usersInChat.get(message.sender_id);
        if (!user) return "Unknown User";
        return props.type === "channel"
            ? (user as ChannelMember).nickname
            : (user as GroupMember).name;
    };

    const getRoleColorByMessageId = (message_id: string): string | null => {
        if (props.type !== "channel") return null;
        const message = messagesById.get(message_id);
        if (!message) return null;
        const member = membersInChat.get(message.sender_id) as ChannelMember | undefined;
        if (!member || !member.role_id) return null;
        return rolesInChat.get(member.role_id)?.color ?? null;
    };

    const loadParticipants = useCallback(async () => {
        try {
            if (props.type === "channel") {
                const members = await GetChannelMembers(props.community.id);
                initUsers(members);
            } else if (props.type === "group") {
                const members = await getAllGroupMembers(props.community.id);
                initUsers(members);
            } else {
                initUsers(props.community as PersonalChat);
            }
        } catch (error) {
            console.error("loadParticipants failed:", error);
        }
    }, [props.type, props.community.id, initUsers]);

    const loadChannelMembersAndRoles = useCallback(async () => {
        const chatId = selectedTopicId || props.community.id;

        try {
            const rolesFromApi = await getAllRoles(props.community.id);

            const storeRoles = (rolesFromApi ?? []).map((r) => {
                const a = r as unknown as Record<string, unknown>;
                return {
                    id: String(a.id ?? a.ID ?? ''),
                    channel_id: String(a.channel_id ?? a.ChannelID ?? props.community.id),
                    name: String(a.name ?? a.Name ?? ''),
                    color: String(a.color ?? a.Color ?? '#4ecdc4'),
                    permissions: String(a.permissions ?? a.Permissions ?? ''),
                    is_mentionable: Boolean(a.is_mentionable ?? a.IsMentionable ?? false),
                    is_default: Boolean(a.is_default ?? a.IsDefault ?? false),
                    created_at: String(a.created_at ?? a.CreatedAt ?? ''),
                    updated_at: String(a.updated_at ?? a.UpdatedAt ?? ''),
                };
            });
            initRoles(storeRoles);
        } catch (e) {
            console.error('[loadChannelMembersAndRoles] getAllRoles failed', e);
        }

        if (props.type === "channel") {
            try {
                const membersFromApi = await GetChannelMembers(props.community.id);
                const storeMembers = (membersFromApi ?? []).map((m) => ({
                    ...m,
                    channel_id: m.channel_id || chatId,
                }));
                initChannelMembers(storeMembers);
            } catch (e) {
                console.error('[loadChannelMembersAndRoles] GetChannelMembers failed', e);
            }
        }
    }, [props.type, props.community.id, selectedTopicId, initRoles, initChannelMembers]);

    const loadReaction = useCallback(async () => {
        const chatId = selectedTopicId || props.community.id;
        const reactions = await getAllReactionsFromChat(chatId);
        initReactions(reactions ?? []);
    }, [selectedTopicId, props.community.id, initReactions]);


    const topicsRef = useRef(topics);
    topicsRef.current = topics;

    // ---- Эффект 1: сообщения (только по activeChatId) ----
    useEffect(() => {
        setIsAtBottom(true);
        listReadyRef.current = false; // сбрасываем при смене чата
        void loadMessages();
    }, [activeChatId, loadMessages]);

    // ---- Эффект 2: участники (только по сообществу) ----
    useEffect(() => {
        void loadParticipants();
    }, [props.type, props.community.id, loadParticipants]);

    // ---- Эффект 3: роли/мемберы канала/реакции (только для канала, по activeChatId) ----
    useEffect(() => {
        if (props.type !== 'channel') return;
        loadChannelMembersAndRoles();
        loadReaction();
    }, [props.type, props.community.id, selectedTopicId, loadChannelMembersAndRoles, loadReaction]);

    // ---- currentTopic ----
    useEffect(() => {
        if (props.type === 'channel') {
            const topic = selectedTopicId
                ? topicsRef.current.find((t) => t.id === selectedTopicId) ?? null
                : null;
            setCurrentTopic(topic);
        } else {
            setCurrentTopic(null);
        }
    }, [props.type, selectedTopicId, topics]);

    useEffect(() => {
        const chatId = activeChatId;
        let cancelled = false;

        async function restorePosition() {
            if (!dbReady || !flatListRef.current) return;
            const pos = await loadPosition();
            if (pos && !cancelled) {
                scrollPositionRef.current = {
                    scrollY: pos.scrollY,
                    contentHeight: pos.contentHeight,
                    contentOffsetHeight: pos.contentOffsetHeight,
                    lastMessageId: pos.lastMessageId,
                };
                setTimeout(() => {
                    if (!cancelled && flatListRef.current) {
                        flatListRef.current.scrollToOffset({
                            offset: pos.scrollY,
                            animated: false,
                        });
                    }
                }, 100);
            }
        }

        void restorePosition();

        return () => {
            cancelled = true;
            if (dbReady && scrollPositionRef.current) {
                void savePosition({
                    scrollY: scrollPositionRef.current.scrollY,
                    contentHeight: scrollPositionRef.current.contentHeight,
                    contentOffsetHeight: scrollPositionRef.current.contentOffsetHeight,
                    lastMessageId: scrollPositionRef.current.lastMessageId,
                });
            }
        };
    }, [activeChatId, dbReady, loadPosition, savePosition]);

    useEffect(() => {
        if (!isReady) return;
        sendData({
            operation: 'switch_community',
            message: {
                id: '',
                chat_id: activeChatId,
                sender_id: '',
                message: '',
                is_my: true,
                is_system: false,
                reply_to_id: '',
                created_at: '',
                updated_at: '',
            },
            reaction: {
                id: '',
                chat_id: '',
                user_id: '',
                message_id: '',
                reaction: '',
                sended_at: ''
            },
            status: '',
            statuses: []
        });
    }, [isReady, sendData, activeChatId]);

    const isMessageForCurrentChat = useCallback((incoming: Message): boolean => {
        if (props.type === 'channel') {
            const isSameChannel = String(incoming.channel_id || '') === String(props.community.id);
            if (!isSameChannel) return false;
            return selectedTopicId ? String(incoming.chat_id) === String(selectedTopicId) : true;
        }
        return (
            String(incoming.chat_id) === String(activeChatId) ||
            String(incoming.chat_id) === String(props.community.id)
        );
    }, [props.type, props.community.id, selectedTopicId, activeChatId]);

    useMessengerSubscription((_raw, parsed) => {
        if (!parsed) return;
        const chatId = selectedTopicId || props.community.id;

        switch (parsed.operation) {
            case 'send': {
                const incoming = parsed.message;
                if (!incoming || !isMessageForCurrentChat(incoming)) return;

                const incomingClientId = (incoming as unknown as { client_id?: string }).client_id;
                const incomingTs = toMs(incoming.created_at);
                let matchedTempId: string | undefined;

                setMessages((prev) => {
                    if (incomingClientId) {
                        const idx = prev.findIndex((m) => m._pending && m._tempId === incomingClientId);
                        if (idx !== -1) {
                            matchedTempId = prev[idx]._tempId;
                            const next = prev.slice();
                            next[idx] = { ...incoming, _pending: false, _failed: false, _tempId: undefined };
                            return next;
                        }
                    }

                    const tempIdx = prev.findIndex((m) => {
                        if (!m._pending || !m.is_my) return false;
                        if (m.message !== incoming.message) return false;
                        const mTs = toMs(m.created_at);
                        if (!Number.isFinite(mTs) || !Number.isFinite(incomingTs)) return false;
                        return Math.abs(mTs - incomingTs) < OPTIMISTIC_MATCH_WINDOW_MS;
                    });
                    if (tempIdx !== -1) {
                        matchedTempId = prev[tempIdx]._tempId;
                        const next = prev.slice();
                        next[tempIdx] = { ...incoming, _pending: false, _failed: false, _tempId: undefined };
                        return next;
                    }

                    if (prev.some((m) => m.id === incoming.id)) return prev;

                    pendingScrollToTopRef.current = true;
                    return [incoming, ...prev];
                });

                if (matchedTempId) {
                    pendingMessagesRef.current.delete(matchedTempId);
                    ack(matchedTempId);
                }

                if (incoming.is_my !== true && incoming.sender_id !== SYSTEM_SENDER_ID) {
                    sendData({
                        operation: 'read',
                        message: {
                            id: incoming.id,
                            chat_id: chatId,
                            sender_id: '',
                            message: '',
                            is_my: true,
                            is_system: false,
                            reply_to_id: '',
                            created_at: '',
                            updated_at: '',
                        },
                        reaction: {
                            id: '',
                            chat_id: '',
                            user_id: '',
                            message_id: '',
                            reaction: '',
                            sended_at: ''
                        },
                        status: '',
                        statuses: []
                    });
                }
                break;
            }
            case 'update': {
                const incoming = parsed.message;
                if (!incoming || !isMessageForCurrentChat(incoming)) return;
                setMessages((prev) =>
                    prev.map((m) => (m.id === incoming.id ? { ...m, ...incoming } : m))
                );
                break;
            }
            case 'delete': {
                const incoming = parsed.message;
                if (!incoming || !isMessageForCurrentChat(incoming)) return;
                setMessages((prev) => prev.filter((m) => m.id !== incoming.id));
                break;
            }
            case 'send_reaction': {
                if (!parsed.reaction) return;
                const r = parsed.reaction;
                const isForCurrent =
                    props.type === 'channel'
                        ? String(parsed.channel_id) === String(props.community.id)
                        : String(r.chat_id) === String(chatId);

                if (!isForCurrent) return;
                const store = useReactionsInChat.getState();
                const pending = Array.from(store.reactions.values())
                    .flat()
                    .find((x) => x._pending && x.message_id === r.message_id && x.reaction === r.reaction);
                if (pending?._tempId) {
                    ack(pending._tempId);
                    store.confirmReaction(pending._tempId, r);
                } else {
                    store.setReactionOnMessage(r);
                }
                break;
            }
            case 'delete_reaction': {
                if (!parsed.reaction) return;
                const reactionChatId = parsed.channel_id ?? parsed.reaction.chat_id;
                const isForCurrent = parsed.channel_id
                    ? reactionChatId === props.community.id
                    : parsed.reaction.chat_id === chatId;
                if (!isForCurrent) return;
                useReactionsInChat.getState().removeReactionOnMessage(parsed.reaction);
                break;
            }
            default:
                break;
        }
    });


    const selectTopic = useCallback((topicId: string) => {
        setSelectedTopicId(topicId);
        closeDrawer();
        setIsAtBottom(true);
    }, [closeDrawer]);

    const groupedTopics = useMemo(() => {
        const directories: { [key: string]: Topic[] } = {};
        topics.forEach((topic) => {
            const lastSlashIndex = topic.name.lastIndexOf('/');
            let directory = "general";
            let topicName = topic.name;
            if (lastSlashIndex !== -1) {
                directory = topic.name.substring(0, lastSlashIndex);
                topicName = topic.name.substring(lastSlashIndex + 1);
            }
            if (!directories[directory]) directories[directory] = [];
            directories[directory].push({ ...topic, name: topicName });
        });
        return directories;
    }, [topics]);

    const hasNoTopics = props.type === "channel" && topics.length === 0;

    const openDrawer = useCallback(() => {
        setIsDrawerVisible(true);
        Animated.parallel([
            Animated.timing(drawerAnim, { toValue: 0, duration: 250, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
            Animated.timing(overlayAnim, { toValue: 1, duration: 250, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        ]).start();
    }, [drawerAnim, overlayAnim]);

    const handleReplyToMessage = useCallback((message: Message) => {
        swipeableRefs.current.forEach((ref) => { if (ref) ref.close(); });
        setReplyMessage(message);
        setReplyRoleColor(props.type === "channel" ? getRoleColor(message.sender_id) : null);
    }, [props.type, getRoleColor]);

    const startEditing = useCallback((message: Message) => {
        const blocks = parseMessageBlocks<Block>(message.message);
        if (blocks.length === 0) {
            Alert.alert('Error', 'Message has no editable content.');
            return;
        }
        setEditMessageData({ id: message.id, blocks });
        closePopup();
        swipeableRefs.current.forEach((ref) => { if (ref) ref.close(); });
    }, [closePopup]);

    const cancelEdit = useCallback(() => {
        setEditMessageData(null);
    }, []);

    const handleEditMessage = useCallback((messageId: string, blocks: Block[]) => {
        const now = String(dayjs().valueOf());
        const serialized = JSON.stringify(blocks);

        setMessages((prev) =>
            prev.map((msg) =>
                msg.id === messageId
                    ? { ...msg, message: serialized, updated_at: now }
                    : msg
            )
        );

        try {
            sendData({
                operation: 'update',
                message: {
                    id: messageId,
                    chat_id: activeChatId,
                    sender_id: '',
                    message: serialized,
                    is_my: true,
                    is_system: false,
                    reply_to_id: replyMessage?.id || '',
                    created_at: now,
                    updated_at: now,
                },
                reaction: {
                    id: '',
                    chat_id: '',
                    user_id: '',
                    message_id: '',
                    reaction: '',
                    sended_at: ''
                },
                status: '',
                statuses: []
            });
            cancelEdit();
        } catch (e) {
            console.error('[WS] failed to send edit', e);
        }
    }, [cancelEdit, sendData, activeChatId, replyMessage?.id]);

    const handleEditMessageFromPopup = useCallback(() => {
        if (!selectedMessage) return;
        startEditing(selectedMessage);
    }, [selectedMessage, startEditing]);

    const handleCopyMessage = useCallback(() => {
        if (!selectedMessage) return;
        const blocks = parseMessageBlocks<any>(selectedMessage.message);

        const text = blocks
            .filter((block: any) => block.type === blockType.Message)
            .map((block: any) => block.message)
            .join('\n');

        if (text.trim()) {
            Clipboard.setString(text);
        } else {
            const mediaTypes = blocks
                .filter((block: any) => block.type !== blockType.Message)
                .map((block: any) => {
                    switch (block.type) {
                        case blockType.Image: return '📷 Image';
                        case blockType.Video: return '📹 Video';
                        case blockType.Voice: return '🎤 Voice';
                        case blockType.Audio: return '🎵 Audio';
                        case blockType.Ring: return '📹 Ring';
                        case blockType.Sticker: return '😊 Sticker';
                        default: return String(block.type);
                    }
                })
                .join(', ');
            Clipboard.setString(`Media message: ${mediaTypes}`);
        }
        closePopup();
    }, [selectedMessage, closePopup]);

    const buildListItems = useCallback((msgs: LocalMessage[]): ListItem[] => {
        const groups: { [key: string]: LocalMessage[] } = {};

        msgs.forEach((message) => {
            const raw = message.created_at;
            const isNumeric = !isNaN(Number(raw)) && String(raw).trim() !== '';
            const parsed = isNumeric ? dayjs(Number(raw)) : dayjs(raw);
            const date = parsed.isValid() ? parsed.format('YYYY-MM-DD') : 'Unknown';

            if (!groups[date]) groups[date] = [];
            groups[date].push(message);
        });

        const items: ListItem[] = [];
        Object.entries(groups)
            .sort((a, b) => b[0].localeCompare(a[0]))
            .forEach(([date, dateMessages]) => {
                const sortedMessages = [...dateMessages].sort(
                    (a, b) => Number(b.created_at) - Number(a.created_at)
                );

                sortedMessages.forEach((msg) =>
                    items.push({ type: 'message', key: msg.id, msg })
                );
                items.push({ type: 'date', key: `date-${date}`, date });
            });

        return items;
    }, []);

    const listItems = useMemo(() => buildListItems(allMessages), [allMessages, buildListItems]);

    useEffect(() => { listItemsRef.current = listItems; }, [listItems]);

    useEffect(() => {
        if (!pendingScrollToTopRef.current) return;
        pendingScrollToTopRef.current = false;

        const scrollToTop = (): void => {
            try {
                flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
                setIsAtBottom(true);
            } catch (error) {
                console.error(error);
            }
        };

        const raf1 = requestAnimationFrame(() => {
            const raf2 = requestAnimationFrame(scrollToTop);
            scrollRafRef.current = raf2;
        });
        scrollRafRef.current = raf1;

        return () => {
            if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
            scrollRafRef.current = null;
        };
    }, [listItems]);

    const onSendMessage = useCallback((blocks: Block[]) => {
        const now = String(dayjs().valueOf());
        const serialized = JSON.stringify(blocks);
        const tempId = `temp_msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

        const optimistic: LocalMessage = {
            id: tempId,
            _tempId: tempId,
            _pending: true,
            _failed: false,
            chat_id: activeChatId,
            sender_id: "",
            message: serialized,
            is_my: true,
            is_system: false,
            reply_to_id: replyMessage?.id || "",
            created_at: now,
            updated_at: "",
        };

        pendingMessagesRef.current.set(tempId, {
            sentAt: Number(now),
            chatId: activeChatId,
        });

        setMessages((prev) => [optimistic, ...prev]);
        pendingScrollToTopRef.current = true;

        track(tempId, () => {
            pendingMessagesRef.current.delete(tempId);
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === tempId
                        ? { ...m, _pending: false, _failed: true }
                        : m
                )
            );
        });

        try {
            sendData({
                operation: 'send',
                message: {
                    id: '',
                    chat_id: activeChatId,
                    sender_id: '',
                    message: serialized,
                    is_my: true,
                    is_system: false,
                    reply_to_id: replyMessage?.id || '',
                    created_at: now,
                    updated_at: '',
                    // @ts-expect-error
                    client_id: tempId,
                },
                reaction: {
                    id: '',
                    chat_id: '',
                    user_id: '',
                    message_id: '',
                    reaction: '',
                    sended_at: ''
                },
                status: '',
                statuses: []
            });
        } catch (e) {
            console.error('[WS] failed to send message', e);
            ack(tempId);
            pendingMessagesRef.current.delete(tempId);
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === tempId ? { ...m, _pending: false, _failed: true } : m
                )
            );
            return;
        }

        cancelReply();
    }, [activeChatId, replyMessage, cancelReply, sendData, track, ack]);

    const retryFailedMessage = useCallback((msg: LocalMessage) => {
        if (!msg._failed) return;
        const tempId = msg.id;

        setMessages((prev) =>
            prev.map((m) =>
                m.id === tempId ? { ...m, _pending: true, _failed: false } : m
            )
        );
        pendingMessagesRef.current.set(tempId, { sentAt: Date.now(), chatId: activeChatId });
        track(tempId, () => {
            pendingMessagesRef.current.delete(tempId);
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === tempId ? { ...m, _pending: false, _failed: true } : m
                )
            );
        });

        try {
            sendData({
                operation: 'send',
                message: {
                    id: '',
                    chat_id: activeChatId,
                    sender_id: '',
                    message: msg.message,
                    is_my: true,
                    is_system: false,
                    reply_to_id: msg.reply_to_id || '',
                    created_at: msg.created_at,
                    updated_at: '',
                    // @ts-expect-error
                    client_id: tempId,
                },
                reaction: {
                    id: '',
                    chat_id: '',
                    user_id: '',
                    message_id: '',
                    reaction: '',
                    sended_at: ''
                },
                status: '',
                statuses: []
            });
        } catch (e) {
            console.error('[WS] retry failed', e);
            ack(tempId);
            setMessages((prev) =>
                prev.map((m) =>
                    m.id === tempId ? { ...m, _pending: false, _failed: true } : m
                )
            );
        }
    }, [activeChatId, sendData, track, ack]);

    const onScrollToIndexFailed = useCallback((info: { index: number }) => {
        const retry = (delay: number): void => {
            setTimeout(() => {
                try {
                    flatListRef.current?.scrollToIndex({ index: info.index, viewPosition: 0.5, animated: true });
                } catch { /* ignore */ }
            }, delay);
        };
        retry(250);
        retry(700);
    }, []);

    const openMessagePopup = useCallback((message: Message) => {
        const node = messageViewRefs.current.get(message.id);
        if (!node) return;

        node.measureInWindow((x, y, width, height) => {
            opacity.value = withTiming(1, { duration: 200 });
            setPopupAnchor({ x, y, width, height });
            setSelectedMessage(message);
            setIsPopupVisible(true);
        });
    }, [opacity]);

    const handleMessagePress = useCallback((message: Message) => {
        if (isPopupVisible) { closePopup(); return; }
        openMessagePopup(message);
    }, [isPopupVisible, closePopup, openMessagePopup]);

    const scrollToMessage = useCallback((messageId: string) => {
        closePopup();

        const targetIndex = listItemsRef.current.findIndex(
            (item) => item.type === 'message' && item.key === messageId,
        );
        if (targetIndex === -1) return;

        try {
            flatListRef.current?.scrollToIndex({ index: targetIndex, viewPosition: 0.5, animated: true });
        } catch {}

        if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        setHighlightedMessageId(null);
        requestAnimationFrame(() => setHighlightedMessageId(messageId));
        highlightTimerRef.current = setTimeout(() => setHighlightedMessageId(null), 1600);
    }, [closePopup]);

    const handleReactionSelect = useCallback((emoji: string) => {
        if (!selectedMessage) {
            closePopup();
            return;
        }

        const messageId = selectedMessage.id;
        const tempId = `temp_reaction_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

        const optimistic: LocalReaction = {
            id: tempId,
            _tempId: tempId,
            _pending: true,
            chat_id: activeChatId,
            user_id: '',
            message_id: messageId,
            reaction: emoji,
            sended_at: String(dayjs().valueOf()),
        };

        useReactionsInChat.getState().setReactionOnMessage(optimistic);
        track(tempId, () => {
            useReactionsInChat.getState().rollbackReaction(tempId);
        });

        try {
            sendData({
                operation: 'send_reaction',
                message: {
                    id: messageId,
                    chat_id: activeChatId,
                    sender_id: '',
                    message: '',
                    is_my: true,
                    is_system: false,
                    reply_to_id: '',
                    created_at: '',
                    updated_at: '',
                },
                reaction: {
                    id: tempId,
                    chat_id: activeChatId,
                    user_id: '',
                    message_id: messageId,
                    reaction: emoji,
                    sended_at: '',
                },
                status: '',
                statuses: []
            });
        } catch (e) {
            console.error('[WS] failed to send reaction', e);
            ack(tempId);
            useReactionsInChat.getState().rollbackReaction(tempId);
        }

        closePopup();
    }, [selectedMessage, closePopup, sendData, activeChatId, track, ack]);

    const handleDeleteMessage = useCallback(() => {
        if (!selectedMessage) return;

        const deleted = selectedMessage;
        setMessages((prev) => prev.filter((msg) => msg.id !== deleted.id));
        closePopup();

        try {
            sendData({
                operation: 'delete',
                message: {
                    id: deleted.id,
                    channel_id: props.community.id,
                    chat_id: deleted.chat_id,
                    sender_id: '',
                    message: '',
                    is_my: true,
                    is_system: false,
                    reply_to_id: '',
                    created_at: deleted.created_at,
                    updated_at: '',
                },
                reaction: {
                    id: '',
                    chat_id: '',
                    user_id: '',
                    message_id: '',
                    reaction: '',
                    sended_at: ''
                },
                status: '',
                statuses: []
            });
        } catch (e) {
            console.error('[WS] failed to delete message', e);
            setMessages((prev) => [deleted, ...prev]);
        }
    }, [selectedMessage, closePopup, sendData, activeChatId]);

    const sendTypingStart = useCallback(() => {
        try {
            sendData({
                operation: 'typing_start',
                message: {
                    id: '',
                    chat_id: activeChatId,
                    sender_id: '',
                    message: '',
                    is_my: true,
                    is_system: false,
                    reply_to_id: '',
                    created_at: String(dayjs().valueOf()),
                    updated_at: '',
                },
                reaction: {
                    id: '',
                    chat_id: '',
                    user_id: '',
                    message_id: '',
                    reaction: '',
                    sended_at: ''
                },
                status: '',
                statuses: []
            });
        } catch (e) {
            console.error('[WS] failed to send typing_start', e);
        }
    }, [sendData, activeChatId]);

    const sendTypingStop = useCallback(() => {
        try {
            sendData({
                operation: 'typing_stop',
                message: {
                    id: '',
                    chat_id: activeChatId,
                    sender_id: '',
                    message: '',
                    is_my: true,
                    is_system: false,
                    reply_to_id: '',
                    created_at: String(dayjs().valueOf()),
                    updated_at: '',
                },
                reaction: {
                    id: '',
                    chat_id: '',
                    user_id: '',
                    message_id: '',
                    reaction: '',
                    sended_at: ''
                },
                status: '',
                statuses: []
            });
        } catch (e) {
            console.error('[WS] failed to send typing_stop', e);
        }
    }, [sendData, activeChatId]);

    const checkIfAtBottom = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
        const { contentOffset } = event.nativeEvent;
        const isBottom = contentOffset.y <= 20;
        setIsAtBottom((prev) => (prev === isBottom ? prev : isBottom));
    }, []);

    const renderMessage = useCallback((msg: LocalMessage) => {
        const isSystem = msg.is_system === true || msg.sender_id === SYSTEM_SENDER_ID;

        const user = usersInChat.get(msg.sender_id);
        const replyMsg = msg.reply_to_id
            ? messagesById.get(msg.reply_to_id) ?? null
            : null;
        const replyUserName = msg.reply_to_id && replyMsg
            ? getUserNameByMessageId(msg.reply_to_id)
            : null;
        const replyRoleColorValue = msg.reply_to_id && replyMsg
            ? getRoleColorByMessageId(msg.reply_to_id)
            : null;

        const messageReactions = reactionsRef.current.get(msg.id) || [];

        const avatarCandidate =
            (user as { avatar?: string[] | string } | undefined)?.avatar;
        const avatarUri: string | undefined = Array.isArray(avatarCandidate)
            ? avatarCandidate[0]
            : typeof avatarCandidate === 'string'
                ? avatarCandidate
                : undefined;

        const messageContent = (
            <View
                ref={(ref) => {
                    if (ref) messageViewRefs.current.set(msg.id, ref);
                    else messageViewRefs.current.delete(msg.id);
                }}
                collapsable={false}
            >
                <TouchableOpacity
                    onPress={() => handleMessagePress(msg)}
                    activeOpacity={1}
                    style={styles.messagePressable}
                >
                    <MessageItem
                        key={msg.id}
                        item={msg}
                        pending={msg._pending === true}
                        failed={msg._failed === true}
                        onRetry={() => retryFailedMessage(msg)}
                        reactions={messageReactions}
                        avatar={avatarUri}
                        userName={
                            isSystem
                                ? "system"
                                : msg.is_my
                                    ? "me"
                                    : props.type === "channel"
                                        ? (user as ChannelMember | undefined)?.nickname ?? "Unknown"
                                        : (user as GroupMember | undefined)?.name ?? "Unknown"
                        }
                        nickNameColor={props.type === "channel" ? getRoleColor(msg.sender_id) : ""}
                        isSystem={isSystem}
                        replyMessage={replyMsg}
                        replyUserName={replyUserName}
                        replyRoleColor={replyRoleColorValue}
                        isHighlighted={highlightedMessageId === msg.id}
                        onReplyPress={msg.reply_to_id ? () => scrollToMessage(msg.reply_to_id) : undefined}
                    />
                </TouchableOpacity>
            </View>
        );

        if (isSystem) {
            return <View key={msg.id} style={styles.messageWrapper}>{messageContent}</View>;
        }

        return (
            <ReanimatedSwipeable
                key={msg.id}
                ref={(ref: React.ComponentRef<typeof ReanimatedSwipeable> | null) => {
                    if (ref) swipeableRefs.current.set(msg.id, ref);
                    else swipeableRefs.current.delete(msg.id);
                }}
                renderRightActions={() => (
                    <View style={styles.swipePlaceholder}>
                        <Text style={styles.swipePlaceholderText}>↩</Text>
                    </View>
                )}
                rightThreshold={30}
                overshootRight={false}
                friction={1}
                onSwipeableWillOpen={() => {
                    swipeableRefs.current.forEach((ref, id) => {
                        if (id !== msg.id && ref) ref.close();
                    });
                    handleReplyToMessage(msg);
                    swipeableRefs.current.get(msg.id)?.close();
                }}
                containerStyle={styles.swipeableContainer}
            >
                {messageContent}
            </ReanimatedSwipeable>
        );

    }, [
        handleMessagePress,
        usersInChat,
        membersInChat,
        rolesInChat,
        messagesById,
        highlightedMessageId,
        scrollToMessage,
        handleReplyToMessage,
        props.type,
        retryFailedMessage,
        getRoleColor,
    ]);

    const renderListItem = useCallback(({ item }: { item: ListItem }) => {
        if (item.type === 'date') return <DateSeparator date={item.date} />;
        return renderMessage(item.msg);
    }, [renderMessage]);

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : "padding"}
            style={styles.container}
            keyboardVerticalOffset={Platform.OS === 'ios' ? HEADER_HEIGHT + insets.top : 0}
        >
            <View style={styles.container}>
                <View style={styles.headerWrapper}>
                    <HeaderFormation
                        type={props.type}
                        community={props.community}
                        isSyncing={isLoading}
                        CURRENT_USER_ID={""}
                        openChatInfo={() => setChatInfoVisable(true)}
                        topic={currentTopic}
                        onBack={handleBack}
                        onOpenTopics={props.type === "channel" ? openDrawer : undefined}
                        onSettings={() => {
                            if (props.type === "group") {
                                setGroupSettingsVisible(true);
                            } else {
                                setChannelSettingsVisible(true);
                            }
                        }}
                        onClearChat={() => { void clearChat(); }}
                    />
                </View>

                {hasNoTopics ? (
                    <View style={styles.emptyStateWrapper}>
                        <Ionicons
                            name="chatbubbles-outline"
                            size={64}
                            color="rgba(255, 255, 255, 0.25)"
                        />
                        <Text style={styles.emptyStateTitle}>No topics</Text>
                        <Text style={styles.emptyStateSubtitle}>
                            Unable to start a conversation
                        </Text>
                    </View>
                ) : (
                    <>
                        <View style={styles.listWrapper}>
                            {listItems.length === 0 && (isInitialLoading || isLoading) ? (
                                <ChatMessagesSkeleton isGroupOrChannel={props.type !== 'personal_chat'} />
                            ) : (
                                <FlatList<ListItem>
                                    ref={flatListRef}
                                    data={listItems}
                                    extraData={{
                                        messagesById,
                                        usersInChat,
                                        membersInChat,
                                        rolesInChat,
                                        highlightedMessageId,
                                        reactions,
                                    }}
                                    renderItem={renderListItem}
                                    keyExtractor={(item) => item.key}
                                    contentContainerStyle={styles.listContent}
                                    style={styles.listStyle}
                                    inverted
                                    keyboardDismissMode="none"
                                    showsVerticalScrollIndicator={false}
                                    bounces={false}
                                    overScrollMode="never"
                                    onContentSizeChange={() => {
                                        // Список впервые измерен — разрешаем loadOlder/loadNewer.
                                        requestAnimationFrame(() => {
                                            listReadyRef.current = true;
                                        });
                                    }}
                                    onEndReached={() => {
                                        if (!listReadyRef.current) return;
                                        if (hasMore && !isLoading) {
                                            void loadOlder();
                                        }
                                    }}
                                    onEndReachedThreshold={0.2}
                                    onStartReached={() => {
                                        if (!listReadyRef.current) return;
                                        if (hasMore && !isLoading) {
                                            void loadNewer();
                                        }
                                    }}
                                    onStartReachedThreshold={0.2}
                                    onScrollBeginDrag={() => {
                                        if (isPopupVisible) closePopup();
                                    }}
                                    onScroll={(event) => {
                                        checkIfAtBottom(event);
                                        if (isPopupVisible) closePopup();

                                        const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
                                        scrollPositionRef.current = {
                                            scrollY: contentOffset.y,
                                            contentHeight: contentSize.height,
                                            contentOffsetHeight: layoutMeasurement.height,
                                            lastMessageId: null,
                                        };
                                    }}
                                    scrollEventThrottle={16}
                                    onScrollToIndexFailed={onScrollToIndexFailed}
                                    maintainVisibleContentPosition={{
                                        minIndexForVisible: 0,
                                        autoscrollToTopThreshold: 50,
                                    }}
                                    initialNumToRender={20}
                                    maxToRenderPerBatch={10}
                                    windowSize={10}
                                    viewabilityConfig={viewabilityConfig}
                                    onViewableItemsChanged={onViewableItemsChanged}
                                />
                            )}
                        </View>

                        <View style={styles.inputWrapper}>
                            <KeyboardAvoidingView
                                style={styles.inputKeyboard}
                                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                                keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
                            >
                                <InputFormation
                                    replyMessage={replyMessage ? {
                                        id: replyMessage.id,
                                        sender_id: replyMessage.sender_id,
                                        message: replyMessage.message,
                                        is_my: replyMessage.is_my,
                                        sender_name: props.type === "channel"
                                            ? (usersInChat.get(replyMessage.sender_id) as ChannelMember | undefined)?.nickname
                                            : (usersInChat.get(replyMessage.sender_id) as GroupMember | undefined)?.name,
                                    } : null}
                                    onJoinChat={() => joinChat()}
                                    replyRoleColor={replyRoleColor}
                                    onSend={onSendMessage}
                                    onEditMessage={handleEditMessage}
                                    onCancelReply={cancelReply}
                                    editMessageData={editMessageData}
                                    onCancelEdit={cancelEdit}
                                    permissionsToChat={"111111"}
                                    headerHeight={HEADER_HEIGHT}
                                    draftKey={`${props.type}:${props.community.id}`}
                                    startTyping={sendTypingStart}
                                    stopTyping={sendTypingStop}
                                />
                            </KeyboardAvoidingView>
                        </View>
                    </>
                )}

                {isPopupVisible && selectedMessage && (
                    <MessageInfoPopup
                        visible={isPopupVisible}
                        message={selectedMessage}
                        anchor={popupAnchor}
                        onClose={closePopup}
                        onSendReaction={handleReactionSelect}
                        onCopy={handleCopyMessage}
                        onEdit={handleEditMessageFromPopup}
                        onDelete={handleDeleteMessage}
                        type={props.type}
                    />
                )}

                <ChatInfoFormation
                    visible={chatInfoVisable}
                    type={props.type}
                    community={props.community}
                    otherUser={props.type === 'personal_chat' ? (props.community as PersonalChat) : undefined}
                    selectedUser={selectedUser}
                    onSelectUser={setSelectedUser}
                    onClose={() => {
                        setSelectedUser(null);
                        setChatInfoVisable(false);
                    }}
                    onEdit={() => {
                        if (props.type === "channel") {
                            setChannelSettingsVisible(true);
                        } else if (props.type === "group") {
                            setGroupSettingsVisible(true);
                        }
                    }}
                    onLeave={() => { void leaveChat(); }}
                    onlineCount={onlineCountFromChat}
                    isInteractUsers={true}
                />

                {props.type === "group" && (
                    <GroupSettings
                        visible={groupSettingsVisible}
                        onClose={() => setGroupSettingsVisible(false)}
                        group={props.community as Group}
                        permission="111111"
                    />
                )}

                {props.type === "channel" && (
                    <>
                        <ChannelSettings
                            visible={channelSettingsVisible}
                            onClose={() => setChannelSettingsVisible(false)}
                            avatars={(props.community as Channel).icon_urls}
                            topics={topics}
                            directorys={directorys}
                            members={Array.from(membersInChat.values()) as ChannelMember[]}
                            roles={Array.from(rolesInChat.values()) as unknown as Role[]}
                            permissions="111111"
                            channelName={(props.community as Channel).name}
                            channelDescription={(props.community as Channel).description}
                            channelId={props.community.id}
                            onChannelDeleted={() => props.onBack()}
                            onChannelLeft={() => props.onBack()}
                            onTopicsChanged={(list) => setTopics(list)}
                            onDirectoriesChanged={(list) => setDirectorys(list)}
                        />
                        <TopicsDrawer
                            isVisible={isDrawerVisible}
                            drawerAnim={drawerAnim}
                            overlayAnim={overlayAnim}
                            groupedTopics={groupedTopics}
                            selectedTopicId={selectedTopicId}
                            onSelectTopic={selectTopic}
                            onClose={closeDrawer}
                        />
                    </>
                )}
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0a0c10' },
    headerWrapper: { height: HEADER_HEIGHT, backgroundColor: '#0a0c1000', zIndex: 10 },
    listWrapper: { flex: 1, backgroundColor: '#0a0c10' },
    listStyle: { flex: 1, backgroundColor: '#0a0c10' },
    inputWrapper: { backgroundColor: '#0a0c1004' },
    inputKeyboard: { backgroundColor: '#0a0c1000' },
    listContent: { paddingHorizontal: 12, paddingVertical: 16, paddingBottom: 8 },
    messagePressable: { backgroundColor: 'transparent', padding: 0, margin: 0 },
    messageWrapper: { marginVertical: 2 },
    swipeableContainer: { backgroundColor: 'transparent', marginVertical: 2 },
    swipePlaceholder: { width: 60, height: '100%', backgroundColor: 'transparent', justifyContent: 'center', alignItems: 'center' },
    swipePlaceholderText: { color: 'transparent', fontSize: 1 },
    emptyStateWrapper: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
        backgroundColor: '#0a0c10',
    },
    emptyStateTitle: {
        fontSize: 20,
        fontFamily: 'MyCustomFont',
        color: 'rgba(255, 255, 255, 0.7)',
        fontWeight: '600',      
        marginTop: 20,
        textAlign: 'center',
    },
    emptyStateSubtitle: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: 'rgba(255, 255, 255, 0.4)',
        marginTop: 8,
        textAlign: 'center',
        letterSpacing: 0.3,
    },
});
