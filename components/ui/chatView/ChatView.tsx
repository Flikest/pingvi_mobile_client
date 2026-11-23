import { GetChannelMembers } from '@/api/channels';
import { getAllGroupMembers } from '@/api/groups';
import { getAllTopics } from '@/api/topics';
import { useMessengerWebSocket } from '@/context/WebSocketMessengerContext';
import { Channel, ChannelMember } from '@/dto/channels';
import { Directory } from "@/dto/directory";
import { Group, GroupMember } from '@/dto/group';
import { Message } from '@/dto/messages';
import { PersonalChat } from '@/dto/personalChat';
import { Role } from "@/dto/roles";
import { Topic } from '@/dto/topics';
import { useChatDatabase } from '@/hooks/useChatDatabase';
import { useMessengerSubscription } from '@/hooks/useMessengerSubscription';
import { usePendingAck } from '@/hooks/usePendingAck';
import { useUserPresence } from '@/store/useUserPresence';
import { Ionicons } from '@expo/vector-icons';
import Clipboard from '@react-native-clipboard/clipboard';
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
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View
} from "react-native";
import { Swipeable } from 'react-native-gesture-handler';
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

/**
 * Приводит created_at к миллисекундам.
 * Сервер шлёт RFC3339 (`"2026-11-23T17:26:55.596+06:00"`),
 * optimistic — ms-string (`"1795433214061"`).
 * Без нормализации fallback-матч всегда проваливается.
 */
const toMs = (v: string | number | undefined | null): number => {
    if (v === undefined || v === null || v === '') return NaN;
    const n = Number(v);
    if (Number.isFinite(n)) return n < 1e12 ? n * 1000 : n;
    const d = dayjs(v as string);
    return d.isValid() ? d.valueOf() : NaN;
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

    const [topics, setTopics] = useState<Topic[]>([]);
    const [isPopupVisible, setIsPopupVisible] = useState<boolean>(false);
    const opacity = useSharedValue(0);

    const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
    const overlayAnim = useRef(new Animated.Value(0)).current;

    const [replyMessage, setReplyMessage] = useState<Message | null>(null);
    const [replyRoleColor, setReplyRoleColor] = useState<string | null>(null);

    const [isAtBottom, setIsAtBottom] = useState(true);
    const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);

    const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
    const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);
    const [currentTopic, setCurrentTopic] = useState<Topic | null>(null);

    const [popupAnchor, setPopupAnchor] = useState<PopupAnchor>({ x: 0, y: 0, width: 0, height: 0 });
    const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);

    const [editMessageData, setEditMessageData] = useState<{
        id: string;
        blocks: Block[];
    } | null>(null);

    const [chatInfoVisable, setChatInfoVisable] = useState<boolean>(false);
    const [channelSettingsVisible, setChannelSettingsVisible] = useState<boolean>(false);
    const [groupSettingsVisible, setGroupSettingsVisible] = useState<boolean>(false);
    const [onlineCountFromChat] = useState<number>(1);

    const swipeableRefs = useRef<Map<string, Swipeable>>(new Map());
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

    const reactionsRef = useRef(reactions);

    /**
     * Карта «в полёте» optimistic-сообщений: tempId → meta.
     * Поддерживает несколько одновременных отправок подряд.
     */
    const pendingMessagesRef = useRef<Map<string, PendingMeta>>(new Map());

    useEffect(() => { reactionsRef.current = reactions; }, [reactions]);

    const activeChatId = selectedTopicId || props.community.id;
    const communityId = props.community.id;

    const { messages, setMessages, dbReady, loadMessages, appendMessage, updateMessage, deleteMessage, savePosition, loadPosition, clearChat, hasMore, isLoading, loadOlder, loadNewer } = useChatDatabase(activeChatId);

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

    useEffect(() => {
        const backAction = (): boolean => {
            if (isDrawerVisible) { closeDrawer(); return true; }
            if (isPopupVisible) { closePopup(); return true; }
            if (replyMessage) { cancelReply(); return true; }
            props.onBack();
            return true;
        };
        const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);
        return () => { backHandler.remove(); };
    }, [isDrawerVisible, isPopupVisible, replyMessage, closeDrawer, closePopup, cancelReply, props]);

    useEffect(() => {
        return () => {
            if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        };
    }, []);

    const getRoleColor = (user_id: string): string => {
        const member = membersInChat.get(user_id);
        if (!member) return "#FFFFFF";
        const role_id = 'role_id' in member ? member.role_id : null;
        if (!role_id) return "#FFFFFF";
        return rolesInChat.get(role_id)?.Color ?? "#FFFFFF";
    };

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
        return rolesInChat.get(member.role_id)?.Color ?? null;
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

    const loadChannelTopics = useCallback(async () => {
        try {
            const result = await getAllTopics(props.community.id);
            setTopics(result);
        } catch (error) {
            console.error("loadChannelTopics failed:", error);
        }
    }, [props.community.id]);

    const loadChannelMembersAndRoles = useCallback(() => {
        const chatId = selectedTopicId || props.community.id;
        initRoles([
            { id: "role_admin", ChannelID: chatId, Name: "admin", Color: "#FF6B6B", Permissions: "1111111111", IsMentionable: true, IsDefault: false, CreatedAt: Date.now().toString(), UpdatedAt: "" },
            { id: "role_moderator", ChannelID: chatId, Name: "moder", Color: "#4CAF50", Permissions: "1101110111", IsMentionable: true, IsDefault: false, CreatedAt: Date.now().toString(), UpdatedAt: "" },
            { id: "role_member", ChannelID: chatId, Name: "member", Color: "#2196F3", Permissions: "1001100111", IsMentionable: false, IsDefault: true, CreatedAt: Date.now().toString(), UpdatedAt: "" },
        ]);

        if (props.type === "channel") {
            initChannelMembers([
                { channel_id: chatId, user_id: "", is_bot: false, is_muted: false, role_id: "role_admin", nickname: "total moron", joined_at: Date.now().toString() },
                { channel_id: chatId, user_id: "" + "1", is_bot: false, is_muted: false, role_id: "role_moderator", nickname: "The sexiest man in the world", joined_at: Date.now().toString() },
                { channel_id: chatId, user_id: "1245230941273", is_bot: false, is_muted: false, role_id: "role_member", nickname: "Hot chick", joined_at: Date.now().toString() },
                { channel_id: chatId, user_id: "29421099821349827", is_bot: false, is_muted: false, role_id: "role_member", nickname: "British villain", joined_at: Date.now().toString() },
                { channel_id: chatId, user_id: "4982134929412970", is_bot: false, is_muted: false, role_id: "role_member", nickname: "pubertal ulcer", joined_at: Date.now().toString() },
            ]);
        }
    }, [props.type, props.community.id, selectedTopicId, initRoles, initChannelMembers]);

    const loadReaction = useCallback(() => {
        const chatId = selectedTopicId || props.community.id;
        initReactions([
            { id: "01", chat_id: chatId, user_id: "", message_id: "000124412444124412", reaction: "🦄", sended_at: Date.now().toString() },
            { id: "02", chat_id: chatId, user_id: "" + "1", message_id: "000124412444124412", reaction: "🤠", sended_at: Date.now().toString() },
            { id: "03", chat_id: chatId, user_id: "", message_id: "000124412444124412", reaction: "💩", sended_at: Date.now().toString() },
            { id: "04", chat_id: chatId, user_id: "" + "1", message_id: "000124412444124412", reaction: "👻", sended_at: Date.now().toString() },
            { id: "05", chat_id: chatId, user_id: "", message_id: "000124412444124412", reaction: "🔥", sended_at: Date.now().toString() },
            { id: "06", chat_id: chatId, user_id: "" + "1", message_id: "000124412444124412", reaction: "🤑", sended_at: Date.now().toString() },
            { id: "07", chat_id: chatId, user_id: "", message_id: "000124412444124412", reaction: "👅", sended_at: Date.now().toString() },
            { id: "08", chat_id: chatId, user_id: "" + "1", message_id: "000124412444124412", reaction: "🦄", sended_at: Date.now().toString() },
        ]);
    }, [selectedTopicId, props.community.id, initReactions]);

    const topicsRef = useRef(topics);
    topicsRef.current = topics;

    useEffect(() => {
        if (props.type === "channel") {
            void loadChannelTopics();
        }
    }, [props.type, props.community.id, loadChannelTopics]);

    useEffect(() => {
        if (props.type === "channel" && !selectedTopicId && topics.length > 0) {
            const generalTopic = topics.find(
                topic => topic.topic_type === "text" && topic.name === "general"
            );
            if (generalTopic) {
                setSelectedTopicId(generalTopic.id);
            }
        }
    }, [props.type, topics, selectedTopicId]);

    useEffect(() => {
        setIsAtBottom(true);
        if (props.type === "channel") {
            const topic = selectedTopicId
                ? topicsRef.current.find((t) => t.id === selectedTopicId) ?? null
                : null;
            setCurrentTopic(topic);
            void loadMessages();
            void loadParticipants();
            loadChannelMembersAndRoles();
            loadReaction();
        } else {
            void loadMessages();
            void loadParticipants();
        }
    }, [props.type, props.community.id, selectedTopicId, loadMessages, loadParticipants, loadChannelMembersAndRoles, loadReaction]);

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
        const channelId = incoming.channel_id;
        if (channelId) {
            return channelId === props.community.id;
        }
        const chatId = selectedTopicId || props.community.id;
        return incoming.chat_id === chatId;
    }, [selectedTopicId, props.community.id, props.type]);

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
                    // 1a. Матч по client_id — заменяем на месте
                    if (incomingClientId) {
                        const idx = prev.findIndex((m) => m._pending && m._tempId === incomingClientId);
                        if (idx !== -1) {
                            matchedTempId = prev[idx]._tempId;
                            const next = prev.slice();
                            next[idx] = { ...incoming, _pending: false, _failed: false, _tempId: undefined };
                            return next;
                        }
                    }

                    // 1b. Fallback: message + окно времени (с toMs)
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

                    // 1c. Дубль по id — игнор
                    if (prev.some((m) => m.id === incoming.id)) return prev;

                    // 1d. Нет optimistic — добавляем
                    pendingScrollToTopRef.current = true;
                    return [incoming, ...prev];
                });

                if (matchedTempId) {
                    pendingMessagesRef.current.delete(matchedTempId);
                    ack(matchedTempId);
                }

                // В БД сохраняем ТОЛЬКО реальное сообщение
                void appendMessage(incoming);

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
                void updateMessage(incoming.id, {
                    message: incoming.message,
                    isMy: incoming.is_my,
                    isSystem: incoming.is_system,
                });
                break;
            }
            case 'delete': {
                const incoming = parsed.message;
                if (!incoming || !isMessageForCurrentChat(incoming)) return;
                setMessages((prev) => prev.filter((m) => m.id !== incoming.id));
                void deleteMessage(incoming.id);
                break;
            }
            case 'send_reaction': {
                if (!parsed.reaction) return;
                const r = parsed.reaction;
                const reactionChatId = parsed.channel_id ?? r.chat_id;
                const isForCurrent = parsed.channel_id
                    ? reactionChatId === props.community.id
                    : r.chat_id === chatId;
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
            case 'user_status_update': {
                const senderId = parsed.message?.sender_id;
                const updateChatId = parsed.message?.chat_id;
                const updateChannelId = parsed.channel_id ?? parsed.message?.channel_id;
                const targetId = updateChannelId ?? updateChatId;
                if (!senderId || !targetId) return;
                const isForCurrent = parsed.channel_id
                    ? targetId === props.community.id
                    : targetId === chatId;
                if (!isForCurrent) return;
                const presence = useUserPresence.getState();
                const next = new Map(presence.presences);
                const cur = next.get(senderId) ?? {
                    user_id: senderId,
                    user_name: '',
                    active_chat: '',
                    typing_chat: '',
                    is_online: '',
                    last_seen: '',
                };
                if (parsed.status === 'typing_start') {
                    next.set(senderId, { ...cur, typing_chat: targetId });
                } else if (parsed.status === 'active_chat_changed') {
                    next.set(senderId, { ...cur, active_chat: targetId });
                } else {
                    return;
                }
                presence.setPresenties(next);
                break;
            }
            case 'user_status': {
                if (Array.isArray(parsed.statuses) && parsed.statuses.length > 0) {
                    const presence = useUserPresence.getState();
                    const next = new Map(presence.presences);
                    for (const s of parsed.statuses) {
                        next.set(s.user_id, {
                            user_id: s.user_id,
                            user_name: s.user_name,
                            active_chat: s.active_chat,
                            typing_chat: s.typing_chat,
                            is_online: s.is_online,
                            last_seen: s.last_seen,
                        } as any);
                    }
                    presence.setPresenties(next);
                    presence.setOnlineUsers(
                        parsed.statuses
                            .filter((s) => String(s.is_online) === 'true')
                            .map((s) => s.user_id)
                    );
                }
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
    }, [props.type, membersInChat, rolesInChat]);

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

        // Optimistic НЕ пишем в БД — только в стейт, пока сервер не подтвердит.
        // Это гарантирует, что _tempId не будет потерян из-за перезагрузки стейта из БД.

        // По таймауту — помечаем как failed (не удаляем!)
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
                    // @ts-expect-error client_id not in DTO yet, сервер его эхом вернёт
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
        } catch { /* handled by onScrollToIndexFailed */ }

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
                    chat_id: activeChatId,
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

    const checkIfAtBottom = useCallback((event: any) => {
        const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
        const bottom = contentSize.height - layoutMeasurement.height;
        const isBottom = contentOffset.y >= bottom - 10;
        setIsAtBottom((prev) => (prev === isBottom ? prev : isBottom));
    }, []);

    const renderMessage = useCallback((msg: LocalMessage) => {
        const isSystem = msg.is_system === true || msg.sender_id === SYSTEM_SENDER_ID;

        const user = usersInChat.get(msg.sender_id);
        const replyMsg = msg.reply_to_id
            ? messagesRef.current.find((m) => m.id === msg.reply_to_id) ?? null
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
            <Swipeable
                key={msg.id}
                ref={(ref) => {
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
                onSwipeableOpen={() => {
                    swipeableRefs.current.forEach((ref, id) => {
                        if (id !== msg.id && ref) ref.close();
                    });
                    handleReplyToMessage(msg);
                    swipeableRefs.current.get(msg.id)?.close();
                }}
                containerStyle={styles.swipeableContainer}
            >
                {messageContent}
            </Swipeable>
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
                        CURRENT_USER_ID={""}
                        openChatInfo={() => setChatInfoVisable(true)}
                        topic={currentTopic}
                        onBack={props.onBack}
                        onOpenTopics={props.type === "channel" ? openDrawer : undefined}
                        onSearch={() => console.log('Search')}
                        onSettings={() => {
                            if (props.type === "group") {
                                setGroupSettingsVisible(true);
                            } else {
                                setChannelSettingsVisible(true);
                            }
                        }}
                        onClearChat={() => { void clearChat(); }}
                        onDeleteChannel={() => console.log('Delete Channel')}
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
                            <FlatList<ListItem>
                                ref={flatListRef}
                                data={listItems}
                                renderItem={renderListItem}
                                keyExtractor={(item) => item.key}
                                contentContainerStyle={styles.listContent}
                                keyboardDismissMode="none"
                                showsVerticalScrollIndicator={false}
                                style={styles.listStyle}
                                maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
                                onScrollToIndexFailed={onScrollToIndexFailed}
                                onScrollBeginDrag={() => { if (isPopupVisible) closePopup(); }}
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
                                    if (contentOffset.y <= 50 && hasMore && !isLoading) {
                                        void loadOlder();
                                    }
                                    if (isAtBottom && hasMore && !isLoading) {
                                        void loadNewer();
                                    }
                                }}
                                initialNumToRender={20}
                                maxToRenderPerBatch={10}
                                windowSize={10}
                                inverted
                            />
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
                    onClose={() => setChatInfoVisable(false)}
                    onEdit={() => console.log('Edit chat')}
                    onLeave={() => console.log('Leave chat')}
                    onMute={() => console.log('Mute chat')}
                    onClearHistory={() => console.log('Clear history')}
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
                            directorys={[] as Directory[]}
                            members={Array.from(membersInChat.values()) as ChannelMember[]}
                            roles={Array.from(rolesInChat.values()) as unknown as Role[]}
                            permissions="111111"
                            channelName={(props.community as Channel).name}
                            channelDescription={(props.community as Channel).description}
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
