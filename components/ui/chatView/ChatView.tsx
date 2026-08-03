import dayjs from "dayjs";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    Animated,
    BackHandler,
    Dimensions,
    Easing,
    FlatList,
    GestureResponderEvent,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    TouchableOpacity,
    View
} from "react-native";
import { useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Channel, Group, Message, PersonalChat, Topic } from "../../../dto/messenger";
import { useReactionsInChat } from "../../../store/useReactions";
import { useUsersInChat } from "../../../store/useUsersInChat";
import { MessageInfoPopup } from "../modals/MessageInfo";
import { DateSeparator } from "./DateSeparator";
import { HeaderFormation } from "./HeaderFormation";
import { InputFormation } from "./InputFormation";
import { MessageItem } from "./MessageItem";
import { TopicsDrawer } from "./TopicsDrawer";
import { CHANNEL_TOPICS, CURRENT_USER_ID } from "./types";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.8;
const HEADER_HEIGHT = 80;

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
    const [answer, setAnswer] = useState<Message | null>(messages[3])
    
    const [isScrolling, setIsScrolling] = useState(false);
    const [isAtBottom, setIsAtBottom] = useState(true);

    const [popupPosition, setPopupPosition] = useState({ x: 0, y: 0 });
    const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);

    const initUsers = useUsersInChat((state) => state.initUsers);
    const usersInChat = useUsersInChat((state) => state.usersInChat) 

    const initReactions = useReactionsInChat((state) => state.initReactions)
    const reactions = useReactionsInChat((state) => state.reactions)

    const flatListRef = useRef<FlatList>(null);
    const initialScrollDone = useRef(false);

    const scrollToEnd = (animated = true) => {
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
        if (messages.length > 0 && isAtBottom) {
            setTimeout(scrollToEnd, 100);
        }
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
            props.onBack();
            return true;
        };

        const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);

        return () => {
            backHandler.remove();
        };
    }, [isDrawerVisible, isPopupVisible]);

    useEffect(() => {
        if (props.type === "channel") {
            initializeChannel();
        } else {
            loadMessages();
        }
        initialScrollDone.current = false;
        setIsAtBottom(true);
    }, [props.type, selectedTopicId]);

    const initializeChannel = () => {
        if (selectedTopicId) {
            const topic = CHANNEL_TOPICS.find(t => t.id === selectedTopicId);
            setCurrentTopic(topic || null);
            loadMessages();
            setTimeout(() => {
                loadParticipants();
                loadReaction();
                loadMessages();
            }, 100);
        }
    };
    
    const loadParticipants = () => {
            initUsers([
            {
                id: CURRENT_USER_ID,
                is_my: true,
                name: "total moron",
                avatar: ["https://i.pinimg.com/236x/0b/46/3e/0b463e0258b9e2be47ade7701aad2f5b.jpg","https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcToxb2DRXiS_AU-51MN9h77ApNhUU4vSC-TPlxs5Y97FVs-e2RKDetqDad-&s=10"],
                email: "total_moron@gmail.com",
                phone_number: "+66666666666",
                profile_status: "🍑",
                risk_profile: "medium",
                is_private: false,
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: CURRENT_USER_ID+"1",
                is_my: false,
                name: "The sexiest man in the world",
                avatar: ["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcToxb2DRXiS_AU-51MN9h77ApNhUU4vSC-TPlxs5Y97FVs-e2RKDetqDad-&s=10"],
                email: "total_moron@gmail.com",
                phone_number:"+66666666666",
                profile_status: "🍑",
                risk_profile: "medium",
                is_private: false,
                created_at: Date.now().toString(),
                updated_at: ""
            },
            {
                id: "1245230941273",
                is_my: false,
                name: "Hot chick",
                avatar: ["https://cs7.pikabu.ru/post_img/2014/02/11/8/1392121341_1359257197.jpg"],
                email: "British_villain@gmail.com",
                phone_number: "+66666666666",
                profile_status: "🍑",
                risk_profile: "medium",
                is_private: false,
                created_at: Date.now().toString(),
                updated_at: ""
            },
            {
                id: "29421099821349827",
                is_my: false,
                name: "British villain",
                avatar: ["https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcToxb2DRXiS_AU-51MN9h77ApNhUU4vSC-TPlxs5Y97FVs-e2RKDetqDad-&s=10"],
                email: "British_villain@gmail.com",
                phone_number: "+66666666666",
                profile_status: "🍑",
                risk_profile: "medium",
                is_private: false,
                created_at: Date.now().toString(),
                updated_at: ""
            },
            {
                id: "4982134929412970",
                is_my: false,
                name: "pubertal ulcer",
                avatar: ["https://avatars.dzeninfra.ru/get-zen_doc/271828/pub_6a56155d35254f60a9784090_6a5615e2949d6777d974d12c/scale_1200"],
                email: "pubertal_ulcer@gmail.com",
                phone_number: "+77777777777",
                profile_status: "🍑",
                risk_profile: "medium",
                is_private: true,
                created_at: Date.now().toString(),
                updated_at: ""
            },
        ])
    }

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
            {
                id: "000001",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([{ type: "text", message: "**Жирный текст** и __курсив__ и ~~зачеркивание~~ и `код` и ```блок кода```" }]),
                is_my: true,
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
                reply_to_id: "",
                created_at: new Date(2001, 8, 11, 13, 15).getTime().toString(),
                updated_at: "",
            },
            {
                id: "000003",
                chat_id: selectedTopicId || props.community.id,
                sender_id: "4982134929412970",
                message: JSON.stringify([{ type: "text", message: "Простое сообщение без форматирования" }]),
                is_my: false,
                reply_to_id: "",
                created_at: new Date(2001, 8, 11, 13, 23).getTime().toString(),
                updated_at: "",
            },
            {
                id: "000004",
                chat_id: selectedTopicId || props.community.id,
                sender_id: "29421099821349827",
                message: JSON.stringify([{ type: "image", message: ["https://i.pinimg.com/1200x/80/41/61/8041616e313acea5c7f75d59245d9643.jpg",]}]),
                is_my: false,
                reply_to_id: "",
                created_at: new Date(2001, 8, 11, 13, 25).getTime().toString(),
                updated_at: "",
            },
            {
                id: "0001232121",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([{ type: "voice", message: "https://samplelib.com/mp3/sample-9s.mp3" }]),
                is_my: true,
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
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "000124412444124412312312312312",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([
                    // експерементальный график без обязательных полей, которые будут на 100% известны только после создания сервиса сохранения графиков
                    {
                        type: "invest chart",
                    },
                ]),
                is_my: true,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "100003",
                chat_id: selectedTopicId || props.community.id,
                sender_id: "4982134929412970",
                message: JSON.stringify([{ type: "text", message: "проверка сообщения без форматирования!" }]),
                is_my: false,
                reply_to_id: "",
                created_at: Date.now().toString(),
                updated_at: "",
            },
            {
                id: "200003",
                chat_id: selectedTopicId || props.community.id,
                sender_id: "4982134929412970",
                message: JSON.stringify([{ type: "text", message: "проверка сообщения без форматирования!" }]),
                is_my: true,
                reply_to_id: "",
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
        initialScrollDone.current = false;
        setIsAtBottom(true);
        setTimeout(() => {
            loadParticipants();
            loadReaction();
            loadMessages();
        }, 100);
    };

    const openDrawer = () => {
        setIsDrawerVisible(true);
        Animated.parallel([
            Animated.spring(drawerAnim, {
                toValue: 0,
                useNativeDriver: true,
                tension: 40,
                friction: 7,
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
            Animated.spring(drawerAnim, {
                toValue: -DRAWER_WIDTH,
                useNativeDriver: true,
                tension: 40,
                friction: 7,
            }),
            Animated.timing(overlayAnim, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
                easing: Easing.inOut(Easing.ease),
            }),
        ]).start(() => {
            setIsDrawerVisible(false);
        });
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

    const groupMessagesByDate = (messages: Message[]) => {
        const groups: { [key: string]: Message[] } = {};

        messages.forEach(message => {
            const date = dayjs(Number(message.created_at)).format('YYYY-MM-DD');
            if (!groups[date]) {
                groups[date] = [];
            }
            groups[date].push(message);
        });

        return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0]));
    };

    const onSendMessage = () => {
        const newMessage: Message = {
            id: String(Date.now()),
            chat_id: selectedTopicId || props.community.id,
            sender_id: CURRENT_USER_ID,
            message: JSON.stringify("привте"),
            is_my: true,
            reply_to_id: "",
            created_at: String(dayjs().valueOf()),
            updated_at: String(dayjs().valueOf()),
        };

        setMessages(prev => [...prev, newMessage]);
        setTimeout(scrollToEnd, 50);
    };

    const onScrollToIndexFailed = () => {
        setTimeout(scrollToEnd, 100);
    };
    
    const closePopup = useCallback(() => {
        opacity.value = withTiming(0, { duration: 200 });
        setIsPopupVisible(false);
        setSelectedMessage(null);
    }, [opacity]);

    const openMessagePopup = useCallback((event: GestureResponderEvent, message: Message) => {
        const { pageY } = event.nativeEvent;
        
        const POPUP_WIDTH = 90;
        const POPUP_HEIGHT = 160;
        const PADDING = 12;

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

        let y = pageY - POPUP_HEIGHT;

        if (y < PADDING) {
            y = PADDING;
        } else if (y + POPUP_HEIGHT > SCREEN_HEIGHT - PADDING) {
            y = SCREEN_HEIGHT - POPUP_HEIGHT - PADDING;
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



    const handleReactionSelect = (emoji: string) => {
        // TODO: прописать отправку реакций на сервер
        closePopup();
    };

    const handleCopyMessage = () => {
        if (!selectedMessage) return;
        console.log('Copy message:', selectedMessage.id);
        closePopup();
    };

    const handleEditMessage = () => {
        if (!selectedMessage) return;
        console.log('Edit message:', selectedMessage.id);
        closePopup();
    };

    const handleDeleteMessage = () => {
        if (!selectedMessage) return;
        console.log('Delete message:', selectedMessage.id);
        setMessages(prev => prev.filter(msg => msg.id !== selectedMessage.id));
        closePopup();
    };

    const renderMessage = useCallback((msg: Message) => {
        return (
            <TouchableOpacity
                key={msg.id}
                onPress={(event) => {
                    handleMessagePress(event, msg);
                    setSelectedMessage(msg)
                }}
                activeOpacity={1}
                style={styles.messagePressable}
            >
                <MessageItem 
                    item={msg}
                    reactions={reactions.get(msg.id)}
                    avatar={usersInChat.get(msg.sender_id)?.avatar?.[0]}
                    userName={usersInChat.get(msg.sender_id)?.name}
                />
            </TouchableOpacity>
        );
    }, [handleMessagePress, reactions, usersInChat]);

    const renderItem = ({ item: [date, dateMessages] }: { item: [string, Message[]] }) => (
        <>
            <DateSeparator date={date} />
            {dateMessages.map((msg: Message) => renderMessage(msg))}
        </>
    );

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
                        topic={currentTopic}
                        onBack={props.onBack}
                        onOpenTopics={props.type === "channel" ? openDrawer : undefined}
                    />
                </View>

                <View style={styles.listWrapper}>
                    <FlatList
                        ref={flatListRef}
                        data={groupMessagesByDate(messages)}
                        renderItem={renderItem}
                        keyExtractor={([date]) => date}
                        contentContainerStyle={styles.listContent}
                        scrollEnabled={true}
                        nestedScrollEnabled={true}
                        showsVerticalScrollIndicator={false}
                        style={{ flex: 1, backgroundColor: '#0a0c10' }}
                        maintainVisibleContentPosition={{
                            minIndexForVisible: 0,
                        }}
                        onScrollToIndexFailed={onScrollToIndexFailed}
                        onContentSizeChange={() => {
                            if (messages.length > 0 && !initialScrollDone.current) {
                                initialScrollDone.current = true;
                                setTimeout(scrollToEnd, 100);
                            }
                        }}
                        onLayout={() => {
                            if (messages.length > 0 && !initialScrollDone.current) {
                                initialScrollDone.current = true;
                                setTimeout(scrollToEnd, 100);
                            }
                        }}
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
                    />
                </View>

                <View style={styles.inputWrapper}>
                    <KeyboardAvoidingView 
                        style={{backgroundColor: '#0a0c1000'}}
                        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}    
                    >
                        <InputFormation
                            answerMessage={answer}
                            onSend={onSendMessage}
                            onCancelAnswer={() => setAnswer(null)}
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
                            onEdit={handleEditMessage}
                            onDelete={handleDeleteMessage}
                        />
                    </View>
                )}

                {props.type === "channel" ? (
                    <TopicsDrawer
                        isVisible={isDrawerVisible}
                        drawerAnim={drawerAnim}
                        overlayAnim={overlayAnim}
                        groupedTopics={groupTopicsByDirectory()}
                        selectedTopicId={selectedTopicId}
                        onSelectTopic={selectTopic}
                        onClose={closeDrawer}
                    />
                ) : (
                    <View></View>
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
    clickMesageItem: {
        backgroundColor: "#ffffff00"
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
    popupContainer: {
        position: 'absolute',
        zIndex: 999,
        elevation: 999,
        padding: 0,
        margin: 0,
    },
});
