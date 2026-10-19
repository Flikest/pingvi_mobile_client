import { Channel, ChannelMember } from '@/dto/channels';
import { Group } from '@/dto/group';
import { Message } from '@/dto/messages';
import { PersonalChat } from '@/dto/personalChat';
import { Topic } from '@/dto/topics';
import Clipboard from '@react-native-clipboard/clipboard';
import dayjs from "dayjs";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Alert,
    Animated,
    BackHandler,
    Dimensions,
    Easing,
    FlatList,
    GestureResponderEvent,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { Swipeable } from 'react-native-gesture-handler';
import { useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChannelMembers } from "../../../store/useChannelMembers";
import { useReactionsInChat } from "../../../store/useReactions";
import { useSharedChartStore, SharedChartEntry } from "../../../store/useSharedChartStore";
import { useUsersInChat } from "../../../store/useUsersInChat";
import { MessageInfoPopup } from "../modals/MessageInfo";
import { ChatInfoFormation } from "./ChatInfoFormation";
import { DateSeparator } from "./DateSeparator";
import { HeaderFormation } from "./HeaderFormation";
import { Block, InputFormation } from "./InputFormation";
import { MessageItem } from "./MessageItem";
import { TopicsDrawer } from "./TopicsDrawer";
import { blockType, CHANNEL_TOPICS, CURRENT_USER_ID } from "./types";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.8;
const HEADER_HEIGHT = 80;

type ListItem =
    | { type: 'message'; key: string; msg: Message }
    | { type: 'date'; key: string; date: string };

export function ChatView(props: {
    type: 'personal_chat' | 'group' | 'channel',
    community: PersonalChat | Channel | Group,
    onBack: () => void
}) {
    const insets = useSafeAreaInsets();
    const [selectedTopicId, setSelectedTopicId] = useState<string | null>(CHANNEL_TOPICS[0].id);
    const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);
    const [currentTopic, setCurrentTopic] = useState<Topic | null>(null);
    
    const [isPopupVisible, setIsPopupVisible] = useState<boolean>(false);
    const opacity = useSharedValue(0);
    
    const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
    const overlayAnim = useRef(new Animated.Value(0)).current;
    
    const [messages, setMessages] = useState<Message[]>([]);

    const [replyMessage, setReplyMessage] = useState<Message | null>(null);
    const [replyRoleColor, setReplyRoleColor] = useState<string | null>(null);
    
    const [isScrolling, setIsScrolling] = useState(false);
    const [isAtBottom, setIsAtBottom] = useState(true);
    const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);

    const [popupPosition, setPopupPosition] = useState({ x: 0, y: 0 });
    const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);

    const [editMessageData, setEditMessageData] = useState<{
        id: string;
        blocks: Block[];
    } | null>(null);

    const [chatInfoVisable, setChatInfoVisable] = useState<boolean>(false)
    const [onlineCountFromChat, setOnlineCountFromChat] = useState<number>(1)

    const swipeableRefs = useRef<Map<string, Swipeable>>(new Map());

    const initUsers = useUsersInChat((state) => state.initUsers);
    const usersInChat = useUsersInChat((state) => state.usersInChat);

    const initChannelMembers = useChannelMembers((state) => state.initChannelMembers);
    const membersInChat = useChannelMembers((state) => state.members)

    const initRoles = useChannelMembers((state) => state.initRoles);
    const rolesInChat = useChannelMembers((state) => state.roles)

    const initReactions = useReactionsInChat((state) => state.initReactions)
    const reactions = useReactionsInChat((state) => state.reactions)

    const flatListRef = useRef<FlatList>(null);
    // Флаг: после отправки сообщения нужно проскроллить список к началу (offset 0)
    const pendingScrollToTopRef = useRef(false);
    const scrollRafRef = useRef<number | null>(null);
    // const initialScrollDone = useRef(false); // Больше не используется
    const listItemsRef = useRef<ListItem[]>([]);
    const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // --- Графики, отправленные с coin-page (кнопка «поделиться») ---
    // Привязка идёт к id community, а НЕ к selectedTopicId: топик одинаков для
    // всех чатов (CHANNEL_TOPICS[0].id), из-за чего сообщение попадало бы во все
    // чаты сразу. Выбор конкретных чатов делает пользователь в ShareChartModal.
    const communityId = props.community.id;

    const sharedCharts = useSharedChartStore((state) => state.sharedCharts);

    const buildSharedChartMessage = useCallback((entry: SharedChartEntry): Message => ({
        id: entry.chart.id,
        chat_id: entry.chatId,
        sender_id: CURRENT_USER_ID,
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

    // Сообщения-графики текущего чата. Живут в глобальном сторе, поэтому
    // переживают перезагрузку списка моками (loadMessages) и переоткрытие чата.
    const sharedChartMessages = useMemo(
        () => sharedCharts
            .filter((entry) => entry.chatId === communityId)
            .map(buildSharedChartMessage),
        [sharedCharts, communityId, buildSharedChartMessage],
    );

    // Подмешиваем графики в локальный список с дедупликацией по id.
    // Зависимость от messages нужна, чтобы вернуть их после каждой перезагрузки
    // списка: loadMessages перезаписывает state моками без графиков.
    useEffect(() => {
        if (sharedChartMessages.length === 0) return;

        const existingIds = new Set(messages.map((msg) => msg.id));
        const missing = sharedChartMessages.filter((msg) => !existingIds.has(msg.id));
        if (missing.length === 0) return;

        pendingScrollToTopRef.current = true;
        setMessages((prev) => {
            const prevIds = new Set(prev.map((msg) => msg.id));
            const toAdd = sharedChartMessages.filter((msg) => !prevIds.has(msg.id));
            return toAdd.length > 0 ? [...toAdd, ...prev] : prev;
        });
    }, [sharedChartMessages, messages]);

    const scrollToEnd = (animated = false) => {
        if (!flatListRef.current || messages.length === 0) return;
        
        try {
            flatListRef.current.scrollToEnd({ animated });
            setIsAtBottom(true);
        } catch (error) {
            console.error(error)
        }
    };

    const checkIfAtBottom = (event: any) => {
        const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
        const bottom = contentSize.height - layoutMeasurement.height;
        const currentPosition = contentOffset.y;
        const isBottom = currentPosition >= bottom - 10;
        
        setIsAtBottom(isBottom);
    };

    useEffect(() => {
        if (messages.length > 0) {
            
        }
    }, [messages]);

    useEffect(() => {
        return () => {
            if (highlightTimerRef.current) {
                clearTimeout(highlightTimerRef.current);
            }
        };
    }, []);

    useEffect(() => {
        console.log('📝 Messages updated:', messages.map(m => ({ id: m.id, updated_at: m.updated_at })));
    }, [messages]);

    useEffect(() => {
        const backAction = () => {
            if (isDrawerVisible) {
                closeDrawer();
                return true;
            }
            if (isPopupVisible) {
                closePopup();
                return true;
            }
            if (replyMessage) {
                cancelReply();
                return true;
            }
            props.onBack();
            return true;
        };

        const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);

        return () => {
            backHandler.remove();
        };
    }, [isDrawerVisible, isPopupVisible, replyMessage]);

    useEffect(() => {
        if (props.type === "channel") {
            initializeChannel();
        } else {
            loadMessages();
        }
        // initialScrollDone.current = false; // Больше не используется
        setIsAtBottom(true);
    }, [props.type, selectedTopicId]);

    const initializeChannel = () => {
        if (selectedTopicId) {
            const topic = CHANNEL_TOPICS.find(t => t.id === selectedTopicId);
            setCurrentTopic(topic || null);
            loadMessages();
            setTimeout(() => {
                loadParticipants();
                loadChannelMembersAndRoles();
                loadReaction();
                loadMessages();
                
            }, 100);
        }
    };

    const permissionMask = "111111"

    const getRoleColor = (user_id: string): string =>  {
        const member = membersInChat.get(user_id);
        if (!member) return "#FFFFFF";
        const role_id = 'role_id' in member ? member.role_id : null;
        if (!role_id) return "#FFFFFF";

        const role = rolesInChat.get(role_id);
        return role ? role.Color : "#FFFFFF";
    }

    const getUserNameByMesageId = (mesage_id: string): string => {
        const message = messages.find(mes => mes.id === mesage_id);
        if (!message) return "Unknown User";

        const user = usersInChat.get(message.sender_id);
        return user ? user.name : "Unknown User";
    }

    const getRoleColorByMesageId = (mesage_id: string): string => {
        const message = messages.find(mes => mes.id === mesage_id);
        if (!message) return "#FFFFFF";

        const member = membersInChat.get(message.sender_id) as ChannelMember
        return member && member.role_id !== "" ? rolesInChat.get(member.role_id)?.Color as string : "#FFFFFF";
    }
    
    const loadParticipants = () => {
        initUsers([
            {
                id: CURRENT_USER_ID,
                name: "total moron",
                avatar: ["https://i.pinimg.com/236x/0b/46/3e/0b463e0258b9e2be47ade7701aad2f5b.jpg","https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcToxb2DRXiS_AU-51MN9h77ApNhUU4vSC-TPlxs5Y97FVs-e2RKDetqDad-&s=10"],
                email: "total_moron@gmail.com",
                phone_number: "+66666666666",
                profile_status: "🍑",
                risk_profile: "medium",
                is_private: false,
                last_time_entered: Date.now().toString(),
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: CURRENT_USER_ID+"1",
                name: "The sexiest man in the world",
                avatar: ["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcToxb2DRXiS_AU-51MN9h77ApNhUU4vSC-TPlxs5Y97FVs-e2RKDetqDad-&s=10"],
                email: "total_moron@gmail.com",
                phone_number:"+66666666666",
                profile_status: "🍑",
                risk_profile: "medium",
                is_private: false,
                last_time_entered: Date.now().toString(),
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "1245230941273",
                name: "Hot chick",
                avatar: ["https://cs7.pikabu.ru/post_img/2014/02/11/8/1392121341_1359257197.jpg"],
                email: "British_villain@gmail.com",
                phone_number: "+66666666666",
                profile_status: "🍑",
                risk_profile: "medium",
                is_private: false,
                last_time_entered: Date.now().toString(),
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "29421099821349827",
                name: "British villain",
                avatar: ["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcToxb2DRXiS_AU-51MN9h77ApNhUU4vSC-TPlxs5Y97FVs-e2RKDetqDad-&s=10"],
                email: "British_villain@gmail.com",
                phone_number: "+66666666666",
                profile_status: "🍑",
                risk_profile: "medium",
                is_private: false,
                last_time_entered: Date.now().toString(),
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "4982134929412970",
                name: "pubertal ulcer",
                avatar: ["https://avatars.dzeninfra.ru/get-zen_doc/271828/pub_6a56155d35254f60a9784090_6a5615e2949d6777d974d12c/scale_1200"],
                email: "pubertal_ulcer@gmail.com",
                phone_number: "+77777777777",
                profile_status: "🍑",
                risk_profile: "medium",
                is_private: true,
                last_time_entered: Date.now().toString(),
                created_at: Date.now().toString(),
                updated_at: "",
            },
        ])
    }

    const loadChannelMembersAndRoles = () => {
        initRoles([
            {
                id: "role_admin",
                ChannelID: selectedTopicId || props.community.id,
                Name: "admin",
                Color: "#FF6B6B",
                Permissions: "1111111111",
                IsMentionable: true,
                IsDefault: false,
                CreatedAt: Date.now().toString(),
                UpdatedAt: "",
            },
            {
                id: "role_moderator",
                ChannelID: selectedTopicId || props.community.id,
                Name: "moder",
                Color: "#4CAF50",
                Permissions: "1101110111",
                IsMentionable: true,
                IsDefault: false,
                CreatedAt: Date.now().toString(),
                UpdatedAt: "",
            },
            {
                id: "role_member",
                ChannelID: selectedTopicId || props.community.id,
                Name: "member",
                Color: "#2196F3",
                Permissions: "1001100111",
                IsMentionable: false,
                IsDefault: true,
                CreatedAt: Date.now().toString(),
                UpdatedAt: "",
            },
        ]);

        if (props.type === "channel") {
            initChannelMembers([
                {
                    channel_id: selectedTopicId || props.community.id,
                    user_id: CURRENT_USER_ID,
                    is_bot: false,
                    is_muted: false,
                    role_id: "role_admin",
                    nickname: "total moron",
                    joined_at: Date.now().toString(),
                },
                {
                    channel_id: selectedTopicId || props.community.id,
                    user_id: CURRENT_USER_ID + "1",
                    is_bot: false,
                    is_muted: false,
                    role_id: "role_moderator",
                    nickname: "The sexiest man in the world",
                    joined_at: Date.now().toString(),
                },
                {
                    channel_id: selectedTopicId || props.community.id,
                    user_id: "1245230941273",
                    is_bot: false,
                    is_muted: false,
                    role_id: "role_member",
                    nickname: "Hot chick",
                    joined_at: Date.now().toString(),
                },
                {
                    channel_id: selectedTopicId || props.community.id,
                    user_id: "29421099821349827",
                    is_bot: false,
                    is_muted: false,
                    role_id: "role_member",
                    nickname: "British villain",
                    joined_at: Date.now().toString(),
                },
                {
                    channel_id: selectedTopicId || props.community.id,
                    user_id: "4982134929412970",
                    is_bot: false,
                    is_muted: false,
                    role_id: "role_member",
                    nickname: "pubertal ulcer",
                    joined_at: Date.now().toString(),
                },
            ]);
        }
    };

    const loadReaction = () => {
        initReactions([
            {
                id: "01",
                ChatID: selectedTopicId || props.community.id,
                UserID: CURRENT_USER_ID,
                MessageID: "000124412444124412",
                Reaction: "🦄",
                SendedAt: Date.now().toString(),
            },
            {
                id: "02",
                ChatID: selectedTopicId || props.community.id,
                UserID: CURRENT_USER_ID + "1",
                MessageID: "000124412444124412",
                Reaction: "🤠",
                SendedAt: Date.now().toString(),
            },
            {
                id: "03",
                ChatID: selectedTopicId || props.community.id,
                UserID: CURRENT_USER_ID,
                MessageID: "000124412444124412",
                Reaction: "💩",
                SendedAt: Date.now().toString(),
            },
            {
                id: "04",
                ChatID: selectedTopicId || props.community.id,
                UserID: CURRENT_USER_ID + "1",
                MessageID: "000124412444124412",
                Reaction: "👻",
                SendedAt: Date.now().toString(),
            },
            {
                id: "05",
                ChatID: selectedTopicId || props.community.id,
                UserID: CURRENT_USER_ID,
                MessageID: "000124412444124412",
                Reaction: "🔥",
                SendedAt: Date.now().toString(),
            },
            {
                id: "06",
                ChatID: selectedTopicId || props.community.id,
                UserID: CURRENT_USER_ID + "1",
                MessageID: "000124412444124412",
                Reaction: "🤑",
                SendedAt: Date.now().toString(),
            },
            {
                id: "07",
                ChatID: selectedTopicId || props.community.id,
                UserID: CURRENT_USER_ID,
                MessageID: "000124412444124412",
                Reaction: "👅",
                SendedAt: Date.now().toString(),
            },
            {
                id: "08",
                ChatID: selectedTopicId || props.community.id,
                UserID: CURRENT_USER_ID + "1",
                MessageID: "000124412444124412",
                Reaction: "🦄",
                SendedAt: Date.now().toString(),
            },
        ]);
    };

    const loadMessages = () => {
        setMessages([
            // Графики, отправленные с coin-page: подмешиваем при каждой загрузке,
            // иначе перезапись списка моками «сотрёт» их
            ...sharedChartMessages,
            {
                id: "000001",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([{ type: "text", message: "**Жирный текст** и __курсив__ и ~~зачеркивание~~ и `код` и ```блок кода```" }]),
                is_my: true,
                is_system: false,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: Date.now().toString(),
            },
            {
                id: "000002",
                chat_id: selectedTopicId || props.community.id,
                sender_id: "1245230941273",
                message: JSON.stringify([
                    {
                        type: "text",
                        message: "**Жирный текст** и __курсив__ и ~~зачеркивание~~ и `код`\n\nА это обычный текст после"
                    },
                    {
                        type: "text",
                        message:`\`\`\`javascript
                            const hello = 'world';
                            console.log(hello);
                            \`\`\``
                    },
                    {
                        type: "text",
                        message: "А это текст после блока кода"
                    },
                    {
                        type: "voice",
                        message: "https://samplelib.com/mp3/sample-9s.mp3",
                    },
                    {
                        type: "video", 
                        message: ["https://samplelib.com/mp4/sample-15s.mp4"],
                    },
                    {
                        type: "ring",
                        message: "https://samplelib.com/mp4/sample-10s-h265.mp4"
                    },
                    {
                        type: "text",
                        messages: "$$x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}$$"
                    }
                ]),
                is_my: false,
                is_system: false,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "000003",
                chat_id: selectedTopicId || props.community.id,
                sender_id: "4982134929412970",
                message: JSON.stringify([{ type: "text", message: "Простое сообщение без форматирования" }]),
                is_my: false,
                is_system: false,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "000004",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID+"1",
                message: JSON.stringify([{ type: "image", message: ["https://i.pinimg.com/1200x/80/41/61/8041616e313acea5c7f75d59245d9643.jpg",]}]),
                is_my: false,
                is_system: false,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "0001232121",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([{ type: "voice", message: "https://samplelib.com/mp3/sample-9s.mp3" }]),
                is_my: true,
                is_system: false,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "0001232122",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([{type:"video", message: ["https://samplelib.com/mp4/sample-15s.mp4", "https://samplelib.com/mp4/sample-15s.mp4", "https://samplelib.com/mp4/sample-15s.mp4", "https://samplelib.com/mp4/sample-15s.mp4", "https://samplelib.com/mp4/sample-15s.mp4"]}]),
                is_my: true,
                is_system: false,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "0001232123",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([{type:"image", message: ["https://i.pinimg.com/736x/fe/36/18/fe361875a7911fdf32e7cee297ee573f.jpg", "https://i.pinimg.com/736x/9e/17/0c/9e170cf03d95a726bedb4dd7dfbb8366.jpg", "https://i.pinimg.com/736x/18/79/86/187986ae105aa91dd97e8a7a59450bd7.jpg", "https://i.pinimg.com/736x/fe/36/18/fe361875a7911fdf32e7cee297ee573f.jpg", "https://i.pinimg.com/736x/9e/17/0c/9e170cf03d95a726bedb4dd7dfbb8366.jpg"]}]),
                is_my: true,
                is_system: false,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "000124412444124412",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([
                    {
                        type: "text",
                        message: "> __Жирный текст__ и *курсив* и ~~зачеркивание~~ и код \n\nА это обычный текст после"
                    },
                    {
                        type: "text",
                        message:`\`\`\`javascript
                            const hello = "world";
                            console.log(hello);
                            \`\`\``
                    },
                    {
                        type: "text",
                        message: "А это текст после блока кода"
                    },
                    {
                        type: "voice",
                        message: "https://samplelib.com/mp3/sample-9s.mp3",
                    },
                    {
                        type: "video", 
                        message: ["https://samplelib.com/mp4/sample-15s.mp4"],
                    },
                    {
                        type: "ring",
                        message: "https://samplelib.com/mp4/sample-10s-h265.mp4"
                    }
                ]),
                is_my: true,
                is_system: false,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "000124412444124412312312312312",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([
                    {
                        type: "invest chart",
                    },
                ]),
                is_my: false,
                is_system: false,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "100003",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([{ type: "text", message: "проверка сообщения без форматирования!" }]),
                is_my: false,
                is_system: false,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "200003",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID+"1",
                message: JSON.stringify([{ type: "text", message: "проверка сообщения без форматирования!" }]),
                is_my: true,
                is_system: false,
                reply_to_id: "100003",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "200004",
                chat_id: selectedTopicId || props.community.id,
                sender_id: "00000000-0000-0000-0000-000000000000",
                message: JSON.stringify([{ type: "text", message: "example of a system message" }]),
                is_my: false,
                is_system: true,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "200005",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([{
                        type: "text",
                        message: "$$x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}$$"
                    }
                ]),
                is_my: false,
                is_system: false,
                reply_to_id: "selectedTopicId || props.community.id",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "200006",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([{
                        type: "text",
                        message: "https://ru.pinterest.com/"
                    }
                ]),
                is_my: false,
                is_system: false,
                reply_to_id: "selectedTopicId || props.community.id",
                created_at: Date.now().toString(),
                updated_at: "",
            },
        ]);
    };

    const selectTopic = (topicId: string) => {
        setSelectedTopicId(topicId);
        const topic = CHANNEL_TOPICS.find(t => t.id === topicId);
        setCurrentTopic(topic || null);
        closeDrawer();
        setIsAtBottom(true);
        setTimeout(() => {
            loadParticipants();
            loadChannelMembersAndRoles();
            loadReaction();
            loadMessages();
        }, 100);
    };

    const openDrawer = () => {
        setIsDrawerVisible(true);
        Animated.parallel([
            Animated.timing(drawerAnim, {
                toValue: 0,
                duration: 250,
                useNativeDriver: true,
                easing: Easing.inOut(Easing.ease),
            }),
            Animated.timing(overlayAnim, {
                toValue: 1,
                duration: 250,
                useNativeDriver: true,
                easing: Easing.inOut(Easing.ease),
            }),
        ]).start();
    };

    const closeDrawer = () => {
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
    };

    const handleReplyToMessage = (message: Message) => {
        swipeableRefs.current.forEach((ref) => {
            if (ref) ref.close();
        });

        setReplyMessage(message);
        const color = props.type === "channel" ? getRoleColor(message.sender_id) : null;
        setReplyRoleColor(color);
        
    };

    const cancelReply = () => {
        setReplyMessage(null);
        setReplyRoleColor(null);
    };

    const startEditing = (message: Message) => {
        console.log('🔄 Starting edit for message:', message.id);
        
        try {
            const blocks = JSON.parse(message.message);
            console.log('📦 Blocks:', blocks);
            
            if (!Array.isArray(blocks)) {
                console.error('Blocks is not an array:', blocks);
                return;
            }
            
            setEditMessageData({
                id: message.id,
                blocks: blocks,
            });
            
            closePopup();
            
            swipeableRefs.current.forEach((ref) => {
                if (ref) ref.close();
            });
            
            
        } catch (error) {
            console.error('❌ Error parsing message for edit:', error);
            Alert.alert('Error', 'Failed to parse message for editing.');
        }
    };

    const handleCopyMessage = useCallback(() => {
        if (!selectedMessage) return;
        
        console.log('📋 Copying message:', selectedMessage.id);
        
        try {
            const blocks = JSON.parse(selectedMessage.message);
            console.log('📦 Blocks:', blocks);

            const textBlocks = blocks
                .filter((block: any) => block.type === 'text')
                .map((block: any) => block.message)
                .join('\n');

            console.log('📝 Text to copy:', textBlocks);

            if (textBlocks.trim()) {
                Clipboard.setString(textBlocks);
                console.log('✅ Text copied successfully');
            } else {
                const mediaTypes = blocks
                    .filter((block: any) => block.type !== 'text')
                    .map((block: any) => {
                        switch(block.type) {
                            case 'image': return '📷 Image';
                            case 'video': return '📹 Video';
                            case 'voice': return '🎤 Voice';
                            case 'audio': return '🎵 Audio';
                            case 'ring': return '📹 Ring';
                            case 'sticker': return '😊 Sticker';
                            default: return block.type;
                        }
                    })
                    .join(', ');
                
                Clipboard.setString(`Media message: ${mediaTypes}`);
                Alert.alert('Copied!', 'Media info copied to clipboard.');
            }

            closePopup();
        } catch (error) {
            console.error('❌ Error copying message:', error);

            try {
                Clipboard.setString(selectedMessage.message);
                Alert.alert('Copied!', 'Raw message copied.');
                closePopup();
            } catch (fallbackError) {
                Alert.alert('Error', 'Failed to copy message.');
            }
        }
    }, [selectedMessage]);


    const handleEditMessage = (messageId: string, blocks: Block[]) => {
        console.log('✏️ Editing message:', messageId, blocks);
        
        setMessages(prevMessages => {
            const updatedMessages = prevMessages.map(msg => {
                if (msg.id === messageId) {
                    const updatedMessage = {
                        ...msg,
                        message: JSON.stringify(blocks),
                        updated_at: String(dayjs().valueOf()),
                    };
                    console.log('✅ Updated message:', updatedMessage);
                    return updatedMessage;
                }
                return msg;
            });
            return updatedMessages;
        });

        cancelEdit();
    };


    const handleEditMessageFromPopup = () => {
        if (!selectedMessage) return;
        startEditing(selectedMessage);
    };

    const cancelEdit = () => {
        setEditMessageData(null);
    };


    const groupTopicsByDirectory = () => {
        const directories: { [key: string]: Topic[] } = {};

        CHANNEL_TOPICS.forEach(topic => {
            const lastSlashIndex = topic.name.lastIndexOf('/');
            let directory = "general";
            let topicName = topic.name;

            if (lastSlashIndex !== -1) {
                directory = topic.name.substring(0, lastSlashIndex);
                topicName = topic.name.substring(lastSlashIndex + 1);
            }

            if (!directories[directory]) {
                directories[directory] = [];
            }

            directories[directory].push({
                ...topic,
                name: topicName,
            });
        });

        return directories;
    };

    const buildListItems = (messages: Message[]): ListItem[] => {
        const groups: { [key: string]: Message[] } = {};

        messages.forEach(message => {
            const date = dayjs(Number(message.created_at)).format('YYYY-MM-DD');
            if (!groups[date]) {
                groups[date] = [];
            }
            groups[date].push(message);
        });

        const items: ListItem[] = [];

        Object.entries(groups)
            .sort((a, b) => a[0].localeCompare(b[0]))
            .forEach(([date, dateMessages]) => {
                dateMessages.forEach(msg => items.push({ type: 'message', key: msg.id, msg }));
                items.push({ type: 'date', key: `date-${date}`, date });
            });

        return items;
    };

    const listItems = useMemo(() => buildListItems(messages), [messages]);

    useEffect(() => {
        listItemsRef.current = listItems;
    }, [listItems]);

    // После отправки сообщения скроллим инвертированный список к началу (offset 0),
    // где теперь находится только что отправленное сообщение.
    // pendingScrollToTopRef выставляется в onSendMessage до обновления messages,
    // поэтому этот effect гарантированно срабатывает после добавления нового элемента.
    useEffect(() => {
        if (!pendingScrollToTopRef.current) return;
        pendingScrollToTopRef.current = false;

        const scrollToTop = () => {
            try {
                flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
                setIsAtBottom(true);
            } catch (error) {
                console.error(error);
            }
        };

        // Двойной rAF: первый — дождаться коммита layout нового элемента,
        // второй — вызвать scrollToOffset, когда FlatList уже знает его размеры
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

    const onSendMessage = (blocks: any[]) => {
        const newMessage: Message = {
            id: String(Date.now()),
            chat_id: selectedTopicId || props.community.id,
            sender_id: CURRENT_USER_ID,
            message: JSON.stringify(blocks),
            is_my: true,
            is_system: false,
            reply_to_id: replyMessage?.id || "",
            created_at: String(dayjs().valueOf()),
            updated_at: "",
        };

        setMessages(prev => [newMessage, ...prev]);

        // Отмечаем, что после рендера нового сообщения нужно проскроллить к началу
        pendingScrollToTopRef.current = true;
    };

    const onScrollToIndexFailed = useCallback((info: { index: number }) => {
        // Если целевое сообщение ещё не отрендерено (виртуализация),
        // повторяем попытку скролла после того, как FlatList отрисует окно
        const retry = (delay: number) => {
            setTimeout(() => {
                try {
                    flatListRef.current?.scrollToIndex({ index: info.index, viewPosition: 0.5, animated: true });
                } catch {
                    
                }
            }, delay);
        };
        retry(250);
        retry(700);
    }, []);
    
    const closePopup = useCallback(() => {
        opacity.value = withTiming(0, { duration: 200 });
        setIsPopupVisible(false);
        setSelectedMessage(null);
    }, [opacity]);

    const openMessagePopup = useCallback((event: GestureResponderEvent, message: Message) => {
        const { pageY } = event.nativeEvent;

        const POPUP_WIDTH = 90;
        const POPUP_HEIGHT = 260;
        const PADDING = 16;
        const HEADER_OFFSET = 80;
        const INPUT_OFFSET = 80;

        let x = (SCREEN_WIDTH / 2) - (POPUP_WIDTH / 2) - 100;

        if (x < PADDING) {
            x = PADDING;
        } else if (x + POPUP_WIDTH > SCREEN_WIDTH - PADDING) {
            x = SCREEN_WIDTH - POPUP_WIDTH - PADDING;
        }

        if (message.is_my) {
            x -= 3;
        } else {
            x += 3;
        }

        const centerY = SCREEN_HEIGHT / 2 - POPUP_HEIGHT;
        const maxOffset = 150;

        const screenCenterY = SCREEN_HEIGHT / 2;
        let offset = (pageY - screenCenterY) * 0.4;

        offset = Math.max(-maxOffset, Math.min(maxOffset, offset));

        let y = centerY + offset;

        const minY = HEADER_OFFSET + PADDING;
        const maxY = SCREEN_HEIGHT - INPUT_OFFSET - POPUP_HEIGHT - PADDING;

        if (y < minY) {
            y = minY;
        } else if (y > maxY) {
            y = maxY;
        }

        opacity.value = withTiming(1, { duration: 200 });
        setIsPopupVisible(true);
        setSelectedMessage(message);
        setPopupPosition({ x, y });
    }, [SCREEN_WIDTH, SCREEN_HEIGHT, opacity]);

    const handleMessagePress = useCallback((event: GestureResponderEvent, message: Message) => {
        if (isPopupVisible) {
            closePopup();
            return;
        }
        
        openMessagePopup(event, message);
    }, [isPopupVisible, closePopup, openMessagePopup]);

    // Скроллит список к сообщению по его id (по клику на reply-блок) и подсвечивает его
    const scrollToMessage = useCallback((messageId: string) => {
        // closePopup идемпотентен — закрывает popup, если он был открыт
        closePopup();

        const targetIndex = listItemsRef.current.findIndex(item => item.type === 'message' && item.key === messageId);
        if (targetIndex === -1) {
            return;
        }

        try {
            flatListRef.current?.scrollToIndex({ index: targetIndex, viewPosition: 0.5, animated: true });
        } catch {
            // сбой виртуализации обработает onScrollToIndexFailed
        }

        if (highlightTimerRef.current) {
            clearTimeout(highlightTimerRef.current);
        }
        // Сброс перед установкой, чтобы анимация перезапустилась при повторном клике на тот же reply
        setHighlightedMessageId(null);
        requestAnimationFrame(() => {
            setHighlightedMessageId(messageId);
        });
        highlightTimerRef.current = setTimeout(() => setHighlightedMessageId(null), 1600);
    }, [closePopup]);

    const handleReactionSelect = (emoji: string) => {
        closePopup();
    };


    const handleDeleteMessage = () => {
        if (!selectedMessage) return;
        console.log('Delete message:', selectedMessage.id);
        setMessages(prev => prev.filter(msg => msg.id !== selectedMessage.id));
        closePopup();
    };

    const renderMessage = useCallback((msg: Message) => {
    const isSystem = msg.sender_id === "00000000-0000-0000-0000-000000000000";
    
    const user = usersInChat.get(msg.sender_id);
    const replyMsg = msg.reply_to_id 
        ? messages.find((m: Message) => m.id === msg.reply_to_id) ?? null
        : null;
    const replyUserName = msg.reply_to_id && replyMsg
        ? getUserNameByMesageId(msg.reply_to_id)
        : null;
    const replyRoleColorValue = msg.reply_to_id && replyMsg
        ? getRoleColorByMesageId(msg.reply_to_id)
        : null;

    const messageReactions = reactions.get(msg.id) || [];

    const messageContent = (
        <TouchableOpacity
            onPress={(event) => {
                handleMessagePress(event, msg);
                setSelectedMessage(msg);
            }}
            activeOpacity={1}
            style={styles.messagePressable}
        >
            <MessageItem
                key={msg.id}
                item={msg}
                reactions={messageReactions}
                avatar={user?.avatar?.[0]}
                userName={user?.name}
                nickNameColor={props.type === "channel" ? getRoleColor(msg.sender_id) : ""}
                isSystem={isSystem}
                replyMessage={replyMsg}
                replyUserName={replyUserName}
                replyRoleColor={replyRoleColorValue}
                isHighlighted={highlightedMessageId === msg.id}
                onReplyPress={msg.reply_to_id ? () => scrollToMessage(msg.reply_to_id) : undefined}
            />
        </TouchableOpacity>
    );

        if (isSystem) {
            return (
                <View key={msg.id} style={styles.messageWrapper}>
                    {messageContent}
                </View>
            );
        }

    return (
        <Swipeable
            key={msg.id}
            ref={ref => {
                if (ref) {
                    swipeableRefs.current.set(msg.id, ref);
                } else {
                    swipeableRefs.current.delete(msg.id);
                }
            }}
            renderRightActions={() => (
                <View style={{ 
                    width: 60, 
                    height: '100%', 
                    backgroundColor: 'transparent',
                    justifyContent: 'center',
                    alignItems: 'center',
                }}>
                    <Text style={{ color: 'transparent', fontSize: 1 }}>↩</Text>
                </View>
            )}
            rightThreshold={30}
            overshootRight={false}
            friction={1}
            onSwipeableOpen={() => {
                swipeableRefs.current.forEach((ref, id) => {
                    if (id !== msg.id && ref) {
                        ref.close();
                    }
                });
                
                handleReplyToMessage(msg);
                
                const ref = swipeableRefs.current.get(msg.id);
                if (ref) {
                    ref.close();
                }
            }}
            containerStyle={styles.swipeableContainer}
        >
            {messageContent}
        </Swipeable>
    );

    }, [handleMessagePress, reactions, usersInChat, messages, highlightedMessageId, scrollToMessage]);

    const renderListItem = useCallback(({ item }: { item: ListItem }) => {
        if (item.type === 'date') {
            return <DateSeparator date={item.date} />;
        }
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
                        CURRENT_USER_ID={CURRENT_USER_ID}
                        openChatInfo={() => setChatInfoVisable(true)}
                        topic={currentTopic}
                        onBack={props.onBack}
                        onOpenTopics={props.type === "channel" ? openDrawer : undefined}
                        onSearch={() => console.log('Search')}
                        onSettings={() => console.log('Settings')}
                        onClearChat={() => console.log('Clear Chat')}
                        onDeleteChannel={() => console.log('Delete Channel')}
                    />
                </View>

                <View style={styles.listWrapper}>
                    <FlatList
                        ref={flatListRef}
                        data={listItems}
                        renderItem={renderListItem}
                        keyExtractor={(item) => item.key}
                        contentContainerStyle={styles.listContent}
                        scrollEnabled={true}
                        nestedScrollEnabled={true}
                        keyboardDismissMode="none"
                        showsVerticalScrollIndicator={false}
                        style={{ flex: 1, backgroundColor: '#0a0c10' }}
                        maintainVisibleContentPosition={{
                            minIndexForVisible: 0,
                        }}
                        onScrollToIndexFailed={onScrollToIndexFailed}
                        onScrollBeginDrag={() => {
                            setIsScrolling(true);
                            if (isPopupVisible) closePopup();
                        }}
                        onScrollEndDrag={() => {
                            setTimeout(() => {
                                setIsScrolling(false);
                            }, 100);
                        }}
                        onScroll={(event) => {
                            checkIfAtBottom(event);
                            if (isPopupVisible) closePopup();
                        }}
                        initialNumToRender={20}
                        maxToRenderPerBatch={10}
                        windowSize={10}
                        removeClippedSubviews={Platform.OS === 'android'}
                        inverted
                    />
                </View>

                <View style={styles.inputWrapper}>
                    <KeyboardAvoidingView 
                        style={{backgroundColor: '#0a0c1000'}}
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}    
                    >
                        <InputFormation
                            replyMessage={replyMessage ? {
                                id: replyMessage.id,
                                sender_id: replyMessage.sender_id,
                                message: replyMessage.message,
                                is_my: replyMessage.is_my,
                                sender_name: usersInChat.get(replyMessage.sender_id)?.name,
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
                        />
                    </KeyboardAvoidingView>
                </View>

                {isPopupVisible && selectedMessage && (
                    <View style={[styles.popupContainer, { left: popupPosition.x, top: popupPosition.y }]}>
                        <MessageInfoPopup
                            visible={isPopupVisible}
                            message={selectedMessage}
                            position={popupPosition}
                            onClose={closePopup}
                            onSendReaction={handleReactionSelect}
                            onCopy={handleCopyMessage}
                            onEdit={handleEditMessageFromPopup}
                            onDelete={handleDeleteMessage}
                        />
                    </View>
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
                    isInteractUsers={permissionMask[0] === "1"}
                />

                {props.type === "channel" && (
                    <TopicsDrawer
                        isVisible={isDrawerVisible}
                        drawerAnim={drawerAnim}
                        overlayAnim={overlayAnim}
                        groupedTopics={groupTopicsByDirectory()}
                        selectedTopicId={selectedTopicId}
                        onSelectTopic={selectTopic}
                        onClose={closeDrawer}
                    />
                )}
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0c10',
    },
    headerWrapper: {
        height: HEADER_HEIGHT,
        backgroundColor: '#0a0c1000',
        zIndex: 10,
    },
    listWrapper: {
        flex: 1,
        backgroundColor: '#0a0c10',
    },
    inputWrapper: {
        backgroundColor: '#0a0c1004',
    },
    listContent: {
        paddingHorizontal: 12,
        paddingVertical: 16,
        paddingBottom: 8,
    },
    messagePressable: {
        backgroundColor: 'transparent',
        padding: 0,
        margin: 0,
    },
    messageWrapper: {
        marginVertical: 2,
    },
    popupContainer: {
        position: 'absolute',
        zIndex: 999,
        elevation: 999,
        padding: 0,
        margin: 0,
    },
    swipeableContainer: {
        backgroundColor: 'transparent',
        marginVertical: 2,
    },
    replySwipeAction: {
        backgroundColor: '#4ecdc4',
        justifyContent: 'center',
        alignItems: 'center',
        width: 100,
        height: '100%',
        borderRadius: 18,
        marginVertical: 4,
        marginRight: 4,
    },
    replySwipeContent: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    replySwipeText: {
        color: '#0a0c10',
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        fontWeight: '600',
    },
});
