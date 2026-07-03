import { Block, Channel, ChannelMember, Group, GroupMember, Message, PersonalChat, Topic } from "@/dto/messenger";
import { encodingMarkdown } from "@/markdownParser/markdownParser";
import dayjs from "dayjs";
import React, { useEffect, useRef, useState } from "react";
import { Animated, BackHandler, Dimensions, FlatList, Image, KeyboardAvoidingView, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { HeaderFormation } from "./HeaderFormation";

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.8;
const CURRENT_USER_ID = "123-123-123";

enum MessageType {
    Message = "text",
    Voice = "voice",
    Video = "video",
    Image = "image",
    File = "file",
    Geo = "geo",
    Contact = "contact",
    assets = "assets"
}

enum CurrentMessageTypeImage {
    Message = "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQVwehqKlWTS2rHPRs6KEsQXWJMMcW8XjBEbA&s",
    Voice = "https://icons.veryicon.com/png/o/business/time-management-merge-daily-diary/voice-283.png",
    Video = "https://www.iconpacks.net/icons/1/free-video-icon-818-thumb.png",
}

// Основной компонент чата
export function ChatView(props: { 
    type: 'personal_chat' | 'group' | 'channel', 
    community: PersonalChat | Channel | Group,
    onBack: () => void 
}) {
    // Моковые данные топиков для канала
    const channelTopics: Topic[] = [
        {
            id: "0000-0000-0000-0000",
            channel_id: "channel_1",
            name: "general chat",
            topic_type: "text",
            position: 0,
            is_private: false,
            created_at: "",
            updated_at: "",
        },
        {
            id: "0000-0000-0000-0001",
            channel_id: "channel_1",
            name: "general voice chat",
            topic_type: "voice",
            position: 1,
            is_private: false,
            created_at: "",
            updated_at: "",
        },
        {
            id: "0000-0000-0000-0002",
            channel_id: "channel_1",
            name: "news/новости проекта",
            topic_type: "text",
            position: 2,
            is_private: false,
            created_at: "",
            updated_at: "",
        },
        {
            id: "0000-0000-0000-0003",
            channel_id: "channel_1",
            name: "feedback/обратная связь",
            topic_type: "text",
            position: 3,
            is_private: false,
            created_at: "",
            updated_at: "",
        },
    ];

    // Состояния для канала
    const [selectedTopicId, setSelectedTopicId] = useState<string | null>(channelTopics[0].id);
    const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);
    const [currentTopic, setCurrentTopic] = useState<Topic | null>(null);
    
    // Анимация для выезжающей панели
    const drawerAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
    const overlayAnim = useRef(new Animated.Value(0)).current;
    
    // Состояния для чата
    const [messages, setMessages] = useState<Message[]>([]);
    const [communityMembers, setCommunityMembers] = useState<ChannelMember[] | GroupMember[] | string[]>([]);
    const [message, setMessage] = useState<string>("");
    const [currentMessageType, setCurrentMessageType] = useState<string>(CurrentMessageTypeImage.Voice);


    // PanResponder для обнаружения свайпа вправо
    const panResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_, gestureState) => {
                // Реагируем только на свайп вправо
                return Math.abs(gestureState.dx) > 20 && gestureState.dx > 0;
            },
            onPanResponderMove: (_, gestureState) => {
                if (gestureState.dx > 0 && !isDrawerVisible) {
                    const newX = Math.min(gestureState.dx, DRAWER_WIDTH);
                    drawerAnim.setValue(-DRAWER_WIDTH + newX);
                    overlayAnim.setValue(newX / DRAWER_WIDTH);
                } else if (isDrawerVisible && gestureState.dx < 0) {
                    const newX = Math.max(-DRAWER_WIDTH + gestureState.dx, -DRAWER_WIDTH);
                    drawerAnim.setValue(newX);
                    overlayAnim.setValue(1 + (gestureState.dx / DRAWER_WIDTH));
                }
            },
            onPanResponderRelease: (_, gestureState) => {
                if (gestureState.dx > 50 && !isDrawerVisible) {
                    openDrawer();
                } else if (gestureState.dx < -50 && isDrawerVisible) {
                    closeDrawer();
                } else {
                    if (isDrawerVisible) {
                        openDrawer();
                    } else {
                        closeDrawer();
                    }
                }
            },
        })
    ).current;

    // Обработка кнопки "Назад" на устройстве
    useEffect(() => {
        const backAction = () => {
            if (isDrawerVisible) {
                closeDrawer();
                return true;
            }
            props.onBack();
            return true;
        };

        BackHandler.addEventListener("hardwareBackPress", backAction);

        // Правильный способ удаления слушателя в новых версиях React Native
        return () => {
            BackHandler.addEventListener("hardwareBackPress", backAction);
        };
    }, []);


    // Загрузка данных при монтировании или смене топика
    useEffect(() => {
        if (props.type === "channel") {
            initializeChannel();
        } else {
            loadMessages();
            loadCommunityMembers();
        }
    }, [props.type, selectedTopicId]);

    const initializeChannel = () => {
        const sortedTopics = [...channelTopics].sort((a, b) => a.position - b.position);
        
        if (!selectedTopicId && !isDrawerVisible) {
            // Если топик не выбран, панель не открывается автоматически
            // Пользователь должен свайпнуть вправо
        } 
        else if (selectedTopicId) {
            const topic = channelTopics.find(t => t.id === selectedTopicId);
            setCurrentTopic(topic || null);
            loadMessages();
            loadCommunityMembers();
        }
    };

    const loadCommunityMembers = () => {
        switch (props.type) {
            case "channel":
                setCommunityMembers([
                    {
                        channel_id: "channel_1",
                        user_id: "123-123-123",
                        is_muted: false,
                        role_id: "role_1",
                        nickname: "дрочер",
                        joined_at: "",
                    }
                ]);
                break;
            case "group":
                break;
            case "personal_chat":
                break;
        }
    };

    const loadMessages = () => {
        setMessages([
            {
                id: "000001",
                chat_id: selectedTopicId || props.community.id,
                sender_id: CURRENT_USER_ID,
                message: JSON.stringify([{ type: MessageType.Message, message: "писюн **писюн** __писюн__ ~~писюн~~ писюн ```писюн``` ||писюн|| 😀😃😄😁😆😅🤣😂🙂🙃🫠😉😊😇🥰😍🤩😘😗☺️"}]),
                message_type: "text",
                is_edited: "",
                reply_to_id: "",
                attachments: [],
                reactions: [],
                created_at: Date.now().toString(),
                updated_at: "",
            },

            {
                id: "000002",
                chat_id: selectedTopicId || props.community.id,
                sender_id: "1245230941273",
                message: JSON.stringify([
                    { 
                        type: "text", 
                        message: "писюн чмо залупа, пенис, хер, давалка, хуй, блядина **писюн** __писюн__ ~~писюн~~ писюн ||писюн|| 😀😃😄😁😆😅🤣😂🙂🙃🫠😉😊😇🥰😍🤩😘😗☺️" 
                    },
                    { 
                        type: "code", 
                        message: "```javascript\nconst hello = 'world';\nconsole.log(hello);\n```" 
                    },
                    { 
                        type: "text", 
                        message: "А это текст после блока кода" 
                    }
                ]),
                message_type: "voice",
                is_edited: "",
                reply_to_id: "",
                attachments: [],
                reactions: [],
                created_at: new Date(2001, 8, 11, 13, 15).getTime().toString(),
                updated_at: "",
            },

            {
                id: "000003",
                chat_id: selectedTopicId || props.community.id,
                sender_id: "4982134929412970",
                message: JSON.stringify([{ type: MessageType.Message, message: "писюн чмо залупа, пенис, хер, давалка, хуй, блядина **писюн** __писюн__ ~~писюн~~ писюн ```писюн``` ||писюн|| 😀😃😄😁😆😅🤣😂🙂🙃🫠😉😊😇🥰😍🤩😘😗☺️"}]),
                message_type: "text",
                is_edited: "",
                reply_to_id: "",
                attachments: [],
                reactions: [],
                created_at: new Date(2001, 8, 11, 13, 23).getTime().toString(),
                updated_at: "",
            },

            {
                id: "000004",
                chat_id: selectedTopicId || props.community.id,
                sender_id: "29421099821349827",
                message: JSON.stringify([{ type: MessageType.Message, message: "писюн **писюн** __писюн__ ~~писюн~~ писюн ```писюн``` ||писюн|| 😀😃😄😁😆😅🤣😂🙂🙃🫠😉😊😇🥰😍🤩😘😗☺️"}]),
                message_type: "text",
                is_edited: "",
                reply_to_id: "",
                attachments: [],
                reactions: [],
                created_at: new Date(2001, 8, 11, 13, 25).getTime().toString(),
                updated_at: "",
            },
        ]);
    };

    const selectTopic = (topicId: string) => {
        setSelectedTopicId(topicId);
        const topic = channelTopics.find(t => t.id === topicId);
        setCurrentTopic(topic || null);
        closeDrawer();
        loadMessages();
        loadCommunityMembers();
    };

    const openDrawer = () => {
        setIsDrawerVisible(true);
        Animated.parallel([
            Animated.spring(drawerAnim, {
                toValue: 0,
                useNativeDriver: true,
                tension: 65,
                friction: 11,
            }),
            Animated.timing(overlayAnim, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }),
        ]).start();
    };

    const closeDrawer = () => {
        setIsDrawerVisible(false);
        Animated.parallel([
            Animated.spring(drawerAnim, {
                toValue: -DRAWER_WIDTH,
                useNativeDriver: true,
                tension: 65,
                friction: 11,
            }),
            Animated.timing(overlayAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
            }),
        ]).start();
    };

    const groupTopicsByDirectory = () => {
        const directories: { [key: string]: Topic[] } = {};
        
        channelTopics.forEach(topic => {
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

    const DateSeparator = ({ date }: { date: string }) => {
        const formattedDate = dayjs(date).format('D MMMM YYYY');
        const today = dayjs().format('D MMMM YYYY');
        const yesterday = dayjs().subtract(1, 'day').format('D MMMM YYYY');
        
        let displayDate = formattedDate;
        if (formattedDate === today) {
            displayDate = 'Today';
        } else if (formattedDate === yesterday) {
            displayDate = 'Yesterday';
        }

        return (
            <View style={styles.dateSeparatorContainer}>
                <View style={styles.dateSeparatorLine} />
                <Text style={styles.dateSeparatorText}>{displayDate}</Text>
                <View style={styles.dateSeparatorLine} />
            </View>
        );
    };


    const MessageFormation = ({ item }: { item: Message }) => {    
        const messageBlocks: any[] = JSON.parse(item.message);
        const isMyMessage = CURRENT_USER_ID === item.sender_id;
        const messageTime = dayjs(Number(item.created_at)).format('HH:mm');

        return (
            <View style={[
                styles.messageWrapper,
                isMyMessage ? styles.myMessageWrapper : styles.otherMessageWrapper
            ]}>
                {isMyMessage ? (
                    <View style={styles.myMessageContainer}>
                        <View style={styles.myMessageBubble}>
                            {messageBlocks.map((block: Block, index: number) => {
                                if (block.type === "text") {
                                    // ✅ ПРАВИЛЬНО: оборачиваем результат в View, чтобы блоки кода были блочными
                                    return (
                                        <View key={index} style={styles.textBlockContainer}>
                                            {encodingMarkdown(block.message)}
                                        </View>
                                    );
                                }
                                if (block.type === MessageType.Voice) {
                                    return (
                                        <View key={index} style={styles.voiceMessageMy}>
                                            <View style={styles.waveContainer}>
                                                <View style={[styles.waveBar, styles.waveBarMy, { height: 8 }]} />
                                                <View style={[styles.waveBar, styles.waveBarMy, { height: 14 }]} />
                                                <View style={[styles.waveBar, styles.waveBarMy, { height: 20 }]} />
                                                <View style={[styles.waveBar, styles.waveBarMy, { height: 14 }]} />
                                                <View style={[styles.waveBar, styles.waveBarMy, { height: 8 }]} />
                                            </View>
                                            <Text style={styles.myMessageText}>🎤 Голосовое</Text>
                                        </View>
                                    );
                                }
                                if (block.type === MessageType.Video) {
                                    return (
                                        <View key={index} style={styles.videoMessageMy}>
                                            <View style={styles.videoIconMy}>
                                                <Text style={styles.playIcon}>▶</Text>
                                            </View>
                                            <Text style={styles.myMessageText}>📹 Видео</Text>
                                        </View>
                                    );
                                }
                                return null;
                            })}
                        </View>
                        <View style={styles.myFooter}>
                            <Text style={styles.myTimeText}>{messageTime}</Text>
                            <View style={styles.statusRow}>
                                <Text style={styles.checkMark}>✓</Text>
                                <Text style={[styles.checkMark, styles.checkMarkSecond]}>✓</Text>
                            </View>
                        </View>
                    </View>
                ) : (
                    <View style={styles.otherMessageContainer}>
                        <View style={styles.otherMessageBubble}>
                            {messageBlocks.map((block: Block, index: number) => {
                                if (block.type === "text") {
                                    // ✅ ПРАВИЛЬНО: оборачиваем результат в View
                                    return (
                                        <View key={index} style={styles.textBlockContainer}>
                                            {encodingMarkdown(block.message)}
                                        </View>
                                    );
                                }
                                if (block.type === MessageType.Voice) {
                                    return (
                                        <View key={index} style={styles.voiceMessageOther}>
                                            <View style={styles.waveContainer}>
                                                <View style={[styles.waveBar, styles.waveBarOther, { height: 8 }]} />
                                                <View style={[styles.waveBar, styles.waveBarOther, { height: 14 }]} />
                                                <View style={[styles.waveBar, styles.waveBarOther, { height: 20 }]} />
                                                <View style={[styles.waveBar, styles.waveBarOther, { height: 14 }]} />
                                                <View style={[styles.waveBar, styles.waveBarOther, { height: 8 }]} />
                                            </View>
                                            <Text style={styles.otherMessageText}>🎤 Голосовое</Text>
                                        </View>
                                    );
                                }
                                if (block.type === MessageType.Video) {
                                    return (
                                        <View key={index} style={styles.videoMessageOther}>
                                            <View style={styles.videoIconOther}>
                                                <Text style={[styles.playIcon, styles.playIconOther]}>▶</Text>
                                            </View>
                                            <Text style={styles.otherMessageText}>📹 Видео</Text>
                                        </View>
                                    );
                                }
                                return null;
                            })}
                        </View>
                        <View style={styles.otherFooter}>
                            <Text style={styles.otherTimeText}>{messageTime}</Text>
                        </View>
                    </View>
                )}
            </View>
        );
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




    const InputFormation = () => {
        return (
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
            >
                <View style={styles.input}>
                    <Image
                        source={{ uri: "https://cdn-icons-png.flaticon.com/512/734/734538.png" }}
                        style={styles.sendImage}
                    />
                    <Image
                        source={{ uri: "https://cdn-icons-png.flaticon.com/512/266/266074.png" }}
                        style={styles.sendImage}
                    />
                    <TextInput 
                        placeholder={"Сообщение"}
                        onChangeText={setMessage}
                        value={message}
                        style={styles.inputBody}
                        placeholderTextColor="#6b7280"
                        multiline
                    />
                    {message !== "" ? (
                        <Pressable>
                            <Image source={{ uri: CurrentMessageTypeImage.Message }} style={styles.sendImage} />
                        </Pressable>
                    ) : (
                        <Pressable onPress={() => setCurrentMessageType(
                            currentMessageType === CurrentMessageTypeImage.Video 
                                ? CurrentMessageTypeImage.Voice 
                                : CurrentMessageTypeImage.Video
                        )}>
                            <Image source={{ uri: currentMessageType }} style={styles.sendImage} />
                        </Pressable>
                    )} 
                </View>
            </KeyboardAvoidingView>
        );
    };

    const renderTopicsDrawer = () => {
        const groupedTopics = groupTopicsByDirectory();

        return (
            <>
                <Animated.View 
                    style={[
                        styles.drawerOverlay,
                        {
                            opacity: overlayAnim,
                            pointerEvents: isDrawerVisible ? 'auto' : 'none',
                        }
                    ]}
                >
                    <Pressable 
                        style={styles.drawerOverlayTouchable} 
                        onPress={closeDrawer} 
                    />
                </Animated.View>
                
                <Animated.View 
                    style={[
                        styles.drawer,
                        {
                            transform: [{ translateX: drawerAnim }],
                        }
                    ]}
                >
                    <View style={styles.drawerHeader}>
                        <Text style={styles.drawerTitle}>Выберите топик</Text>
                        <TouchableOpacity onPress={closeDrawer} style={styles.drawerCloseButton}>
                            <Text style={styles.drawerCloseText}>✕</Text>
                        </TouchableOpacity>
                    </View>
                    
                    <ScrollView 
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={styles.drawerContent}
                    >
                        {Object.entries(groupedTopics).map(([dirName, dirTopics]) => (
                            <View key={dirName} style={styles.drawerSection}>
                                <Text style={styles.drawerSectionTitle}>📁 {dirName}</Text>
                                {dirTopics.map(topic => (
                                    <Pressable
                                        key={topic.id}
                                        onPress={() => selectTopic(topic.id)}
                                        style={[
                                            styles.drawerTopicItem,
                                            selectedTopicId === topic.id && styles.drawerTopicItemActive
                                        ]}
                                    >
                                        <View style={styles.drawerTopicContent}>
                                            <Text style={styles.drawerTopicIcon}>
                                                {topic.topic_type === "voice" ? "🎤" : "💬"}
                                            </Text>
                                            <Text style={[
                                                styles.drawerTopicName,
                                                selectedTopicId === topic.id && styles.drawerTopicNameActive
                                            ]}>
                                                {topic.name}
                                            </Text>
                                        </View>
                                        {selectedTopicId === topic.id && (
                                            <Text style={styles.checkMark}>✓</Text>
                                        )}
                                    </Pressable>
                                ))}
                            </View>
                        ))}
                    </ScrollView>
                </Animated.View>
            </>
        );
    };

    // Рендер для канала без выбранного топика
    if (props.type === "channel" && !selectedTopicId) {
        return (
            <View style={styles.container} {...panResponder.panHandlers}>
                <HeaderFormation 
                    type={props.type}
                    community={props.community}
                    topic={currentTopic}
                    onBack={props.onBack}
                />
                {renderTopicsDrawer()}
            </View>
        );
    }

    // Рендер для чата с выбранным топиком или для группового/личного чата
    return (
        <View style={styles.container} {...panResponder.panHandlers}>
            <HeaderFormation 
                type={props.type}
                community={props.community}
                CURRENT_USER_ID={CURRENT_USER_ID}
                topic={currentTopic}
                onBack={props.onBack}
            />

            <FlatList
                data={groupMessagesByDate(messages)}
                renderItem={({ item: [date, dateMessages] }) => (
                    <>
                        <DateSeparator date={date} />
                        {dateMessages.map((msg) => (
                            <MessageFormation key={msg.id} item={msg} />
                        ))}
                    </>
                )}
                keyExtractor={([date]) => date}
                contentContainerStyle={styles.listContent}
                scrollEnabled={true}
                nestedScrollEnabled={true}
                showsVerticalScrollIndicator={false}
            />

            <InputFormation />
            
            {props.type === "channel" && renderTopicsDrawer()}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0c10',
    },
    
    safeContainer: {
        flex: 1,
        backgroundColor: '#0a0c10',
    },
    
    listContent: {
        paddingHorizontal: 12,
        paddingVertical: 16,
        paddingBottom: 20,
    },
    
    // Разделитель даты
    dateSeparatorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 16,
        paddingHorizontal: 8,
    },
    
    dateSeparatorLine: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(148, 163, 184, 0.15)',
    },
    
    dateSeparatorText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: 'rgba(148, 163, 184, 0.7)',
        paddingHorizontal: 16,
        fontWeight: '500',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    
    messageWrapper: {
        marginVertical: 2,
        paddingHorizontal: 4,
    },
    
    myMessageWrapper: {
        alignItems: 'flex-end',
    },
    
    otherMessageWrapper: {
        alignItems: 'flex-start',
    },
    
    // Мои сообщения
    myMessageContainer: {
        maxWidth: '78%',
    },
    
    myMessageBubble: {
        backgroundColor: '#4ecdc4',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 18,
        borderBottomRightRadius: 4,
    },
    
    myMessageText: {
        fontFamily: "MyCustomFont",
        fontSize: 15,
        color: '#0a0c10',
        lineHeight: 22,
        letterSpacing: 0.2,
        flexWrap: 'wrap',
    },

    
    myFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginTop: 3,
        paddingRight: 4,
        gap: 5,
    },
    
    myTimeText: {
        fontSize: 11,
        color: 'rgba(148, 163, 184, 0.85)',
        fontFamily: 'MyCustomFont',
        fontWeight: '400',
        letterSpacing: 0.3,
    },
    
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    
    checkMark: {
        fontSize: 12,
        color: 'rgba(148, 163, 184, 0.85)',
        fontWeight: '400',
    },
    
    checkMarkSecond: {
        marginLeft: -3,
    },
    
    // Чужие сообщения
    otherMessageContainer: {
        maxWidth: '78%',
    },
    
    otherMessageBubble: {
        backgroundColor: '#1e293b',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 18,
        borderBottomLeftRadius: 4,
        borderWidth: 1,
        borderColor: 'rgba(78, 205, 196, 0.06)',
    },
    
    otherMessageText: {
        fontFamily: "MyCustomFont",
        fontSize: 15,
        color: '#f1f5f9',
        lineHeight: 22,
        letterSpacing: 0.2,
        flexWrap: 'wrap',
    },
    
    otherFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'flex-end',
        marginTop: 3,
        paddingRight: 4,
    },
    
    otherTimeText: {
        fontSize: 11,
        color: 'rgba(148, 163, 184, 0.65)',
        fontFamily: 'MyCustomFont',
        fontWeight: '400',
        letterSpacing: 0.3,
    },
    
    // Голосовые сообщения
    voiceMessageMy: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 2,
    },
    
    voiceMessageOther: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 2,
    },
    
    waveContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    
    waveBar: {
        width: 3,
        borderRadius: 2,
    },
    
    waveBarMy: {
        backgroundColor: '#0a0c10',
    },
    
    waveBarOther: {
        backgroundColor: '#f1f5f9',
    },
    
    // Видео сообщения
    videoMessageMy: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 2,
    },
    
    videoMessageOther: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 2,
    },
    
    videoIconMy: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(10, 12, 16, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(10, 12, 16, 0.06)',
    },
    
    videoIconOther: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.03)',
    },
    
    playIcon: {
        fontSize: 10,
        color: '#0a0c10',
        marginLeft: 2,
    },
    
    playIconOther: {
        color: '#f1f5f9',
    },
    
    // Остальные стили...
    input: {
        flexDirection: "row",
        paddingBottom: 40,
        alignItems: 'center',
        backgroundColor: "rgba(10, 12, 16, 0.95)",
        borderTopWidth: 1,
        borderTopColor: "rgba(78, 205, 196, 0.3)",
        paddingHorizontal: 12,
        paddingVertical: 14,
        gap: 10,
    },
    
    inputBody: {
        flex: 1,
        color: "#ffffff",
        paddingHorizontal: 18,
        height: 46,
        backgroundColor: "#1a2332",
        borderRadius: 23,
        fontSize: 15,
        fontFamily: 'MyCustomFont',
        borderWidth: 1,
        borderColor: 'rgba(78, 205, 196, 0.3)',
    },
    
    sendImage: {
        width: 26,
        height: 26,
        tintColor: '#4ecdc4',
    },
    
    // Стили для выезжающей панели
    drawerOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        zIndex: 100,
    },
    
    drawerOverlayTouchable: {
        flex: 1,
    },
    
    drawer: {
        position: 'absolute',
        top: 0,
        left: 0,
        bottom: 0,
        width: DRAWER_WIDTH,
        backgroundColor: '#14181f',
        zIndex: 101,
        borderRightWidth: 1,
        borderRightColor: 'rgba(255, 255, 255, 0.05)',
    },
    
    drawerHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 60,
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#1a1f26',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    
    drawerTitle: {
        fontSize: 20,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
    },
    
    drawerCloseButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    
    drawerCloseText: {
        color: '#ffffff',
        fontSize: 18,
    },
    
    drawerContent: {
        paddingBottom: 30,
    },
    
    drawerSection: {
        marginTop: 16,
    },
    
    drawerSectionTitle: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        fontWeight: '600',
        letterSpacing: 0.3,
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: 'rgba(78, 205, 196, 0.1)',
        marginBottom: 4,
    },
    
    drawerTopicItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    
    drawerTopicItemActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.15)',
    },
    
    drawerTopicContent: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    
    drawerTopicIcon: {
        fontSize: 20,
        marginRight: 12,
    },
    
    drawerTopicName: {
        fontSize: 15,
        fontFamily: 'MyCustomFont',
        color: '#e0e0e0',
        letterSpacing: 0.2,
        flex: 1,
    },
    
    drawerTopicNameActive: {
        color: '#4ecdc4',
    },

    textBlockContainer: {
        width: '100%', // Важно: чтобы блок кода занимал всю ширину
        // Не добавляйте margin, чтобы текст не сдвигался
    },
    
    // Убедитесь, что в стилях сообщений нет проблем с шириной
    myMessageBubble: {
        backgroundColor: '#4ecdc4',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 18,
        borderBottomRightRadius: 4,
        // Уберите maxWidth, если он есть, или оставьте для красоты
        maxWidth: '100%', // Важно для корректного отображения блоков кода
    },
    
    otherMessageBubble: {
        backgroundColor: '#1e293b',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 18,
        borderBottomLeftRadius: 4,
        borderWidth: 1,
        borderColor: 'rgba(78, 205, 196, 0.06)',
        maxWidth: '100%',
    },

    
    checkMark: {
        color: '#4ecdc4',
        fontSize: 16,
        fontWeight: '600',
    },
});
