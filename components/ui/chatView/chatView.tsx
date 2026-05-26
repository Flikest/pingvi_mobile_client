import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useRef, useState } from 'react';
import {
    FlatList,
    Image,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SvgUri } from 'react-native-svg';

dayjs.extend(relativeTime);
dayjs.locale('ru');

export type Message = {
    id: string;
    text: string;
    senderId: string;
    senderName: string;
    senderAvatar?: string;
    timestamp: string;
    isVoice?: boolean;
    isVideo?: boolean;
    voiceDuration?: number;
}

export type ChatParticipant = {
    id: string;
    name: string;
    avatar: string;
    isOnline: boolean;
    lastSeen?: string;
}

export type ChatData = {
    id: string;
    title: string;
    isGroup: boolean;
    avatar?: string;
    participants: ChatParticipant[];
    messages: Message[];
    onlineCount?: number;
}

interface ChatViewProps {
    chat: ChatData;
    currentUserId: string;
    onBack?: () => void;
    onMenuPress?: () => void;
    onSendMessage?: (text: string) => void;
    onSendVoice?: (uri: string) => void;
    onSendVideo?: (uri: string) => void;
    onLoadMore?: () => void;
}

const formatMessageTime = (dateString: string) => {
    const date = dayjs(dateString);
    const now = dayjs();
    
    if (date.isSame(now, 'day')) {
        return date.format('HH:mm');
    } else if (date.isSame(now, 'year')) {
        return date.format('DD MMM HH:mm');
    } else {
        return date.format('DD.MM.YYYY HH:mm');
    }
};

const formatMessageDate = (dateString: string) => {
    const date = dayjs(dateString);
    const now = dayjs();
    
    if (date.isSame(now, 'day')) {
        return 'Сегодня';
    } else if (date.isSame(now.subtract(1, 'day'), 'day')) {
        return 'Вчера';
    } else if (date.isSame(now, 'year')) {
        return date.format('DD MMMM');
    } else {
        return date.format('DD MMMM YYYY');
    }
};

export function ChatView({ 
    chat, 
    currentUserId, 
    onBack, 
    onMenuPress,
    onSendMessage,
    onSendVoice,
    onSendVideo,
    onLoadMore 
}: ChatViewProps) {
    const [messageText, setMessageText] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const [recordingDuration, setRecordingDuration] = useState(0);
    const flatListRef = useRef<FlatList>(null);
    
    const handleSend = () => {
        if (messageText.trim()) {
            onSendMessage?.(messageText);
            setMessageText('');
        }
    };
    
    const handleStartRecording = () => {
        setIsRecording(true);
        // Тут будет логика записи голосового
    };
    
    const handleStopRecording = () => {
        setIsRecording(false);
        // Тут будет логика отправки голосового
    };
    
    const handleVideoCircle = () => {
        // Тут будет логика записи видео-кружочка
    };
    
    const renderMessage = ({ item }: { item: Message }) => {
        const isOwn = item.senderId === currentUserId;
        const showAvatar = !isOwn && !chat.isGroup;
        
        return (
            <View style={[
                styles.messageRow,
                isOwn ? styles.messageRowOwn : styles.messageRowOther
            ]}>
                {showAvatar && (
                    <View style={styles.messageAvatar}>
                        {item.senderAvatar?.startsWith('http') ? (
                            <Image source={{ uri: item.senderAvatar }} style={styles.messageAvatarImage} />
                        ) : (
                            <SvgUri uri={item.senderAvatar || ''} width={32} height={32} />
                        )}
                    </View>
                )}
                
                <View style={[
                    styles.messageBubble,
                    isOwn ? styles.messageBubbleOwn : styles.messageBubbleOther
                ]}>
                    {chat.isGroup && !isOwn && (
                        <Text style={styles.messageSender}>{item.senderName}</Text>
                    )}
                    
                    {item.isVoice ? (
                        <View style={styles.voiceMessage}>
                            <TouchableOpacity style={styles.voicePlayButton}>
                                <Text style={styles.voicePlayIcon}>▶</Text>
                            </TouchableOpacity>
                            <View style={styles.voiceWaveform}>
                                <View style={[styles.voiceBar, { height: 12 }]} />
                                <View style={[styles.voiceBar, { height: 18 }]} />
                                <View style={[styles.voiceBar, { height: 14 }]} />
                                <View style={[styles.voiceBar, { height: 22 }]} />
                                <View style={[styles.voiceBar, { height: 10 }]} />
                            </View>
                            <Text style={styles.voiceDuration}>{item.voiceDuration}</Text>
                        </View>
                    ) : item.isVideo ? (
                        <View style={styles.videoMessage}>
                            <Text style={styles.videoIcon}>🎥</Text>
                            <Text style={styles.videoText}>Видео-сообщение</Text>
                        </View>
                    ) : (
                        <Text style={[
                            styles.messageText,
                            isOwn ? styles.messageTextOwn : styles.messageTextOther
                        ]}>
                            {item.text}
                        </Text>
                    )}
                    
                    <Text style={[
                        styles.messageTime,
                        isOwn ? styles.messageTimeOwn : styles.messageTimeOther
                    ]}>
                        {formatMessageTime(item.timestamp)}
                    </Text>
                </View>
            </View>
        );
    };
    
    const renderDateSeparator = (messages: Message[], index: number) => {
        if (index === 0) return null;
        
        const currentDate = dayjs(messages[index].timestamp).format('YYYY-MM-DD');
        const prevDate = dayjs(messages[index - 1].timestamp).format('YYYY-MM-DD');
        
        if (currentDate !== prevDate) {
            return (
                <View style={styles.dateSeparator}>
                    <View style={styles.dateLine} />
                    <Text style={styles.dateText}>{formatMessageDate(messages[index].timestamp)}</Text>
                    <View style={styles.dateLine} />
                </View>
            );
        }
        return null;
    };
    
    const getHeaderTitle = () => {
        if (chat.isGroup) {
            return chat.title;
        }
        const otherParticipant = chat.participants.find(p => p.id !== currentUserId);
        return otherParticipant?.name || chat.title;
    };
    
    const getHeaderSubtitle = () => {
        if (chat.isGroup) {
            const onlineCount = chat.participants.filter(p => p.isOnline).length;
            return `${chat.participants.length} участников, ${onlineCount} в сети`;
        }
        const otherParticipant = chat.participants.find(p => p.id !== currentUserId);
        if (otherParticipant?.isOnline) {
            return 'в сети';
        }
        if (otherParticipant?.lastSeen) {
            return `был(а) ${dayjs(otherParticipant.lastSeen).fromNow()}`;
        }
        return 'не в сети';
    };
    
    const getHeaderAvatar = () => {
        if (chat.isGroup) {
            return chat.avatar;
        }
        const otherParticipant = chat.participants.find(p => p.id !== currentUserId);
        return otherParticipant?.avatar;
    };
    
    return (
        <KeyboardAvoidingView 
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
        >
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <TouchableOpacity style={styles.backButton} onPress={onBack}>
                        <Text style={styles.backIcon}>←</Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity style={styles.headerInfo} onPress={onMenuPress}>
                        {getHeaderAvatar() ? (
                            getHeaderAvatar()?.startsWith('http') ? (
                                <Image source={{ uri: getHeaderAvatar() }} style={styles.headerAvatar} />
                            ) : (
                                <SvgUri uri={getHeaderAvatar() || ''} width={44} height={44} />
                            )
                        ) : (
                            <View style={styles.headerAvatarPlaceholder}>
                                <Text style={styles.headerAvatarText}>
                                    {getHeaderTitle().charAt(0).toUpperCase()}
                                </Text>
                            </View>
                        )}
                        
                        <View style={styles.headerTextContainer}>
                            <Text style={styles.headerTitle} numberOfLines={1}>
                                {getHeaderTitle()}
                            </Text>
                            <Text style={styles.headerSubtitle}>{getHeaderSubtitle()}</Text>
                        </View>
                    </TouchableOpacity>
                </View>
                
                <TouchableOpacity style={styles.menuButton} onPress={onMenuPress}>
                    <View style={styles.burgerIcon}>
                        <View style={styles.burgerLine} />
                        <View style={styles.burgerLine} />
                        <View style={styles.burgerLine} />
                    </View>
                </TouchableOpacity>
            </View>
            
            {/* Messages */}
            <FlatList
                ref={flatListRef}
                data={chat.messages}
                keyExtractor={(item) => item.id}
                renderItem={({ item, index }) => (
                    <>
                        {renderDateSeparator(chat.messages, index)}
                        {renderMessage({ item })}
                    </>
                )}
                onEndReached={onLoadMore}
                onEndReachedThreshold={0.5}
                contentContainerStyle={styles.messagesContainer}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
            />
            
            {/* Input Bar */}
            <View style={styles.inputContainer}>
                {isRecording ? (
                    <View style={styles.recordingContainer}>
                        <TouchableOpacity style={styles.recordingCancel} onPress={() => setIsRecording(false)}>
                            <Text style={styles.recordingCancelText}>✕</Text>
                        </TouchableOpacity>
                        <View style={styles.recordingIndicator}>
                            <View style={styles.recordingDot} />
                            <Text style={styles.recordingText}>
                                Запись {recordingDuration}
                            </Text>
                        </View>
                        <TouchableOpacity style={styles.recordingSend} onPress={handleStopRecording}>
                            <Text style={styles.recordingSendText}>✓</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <>
                        <TouchableOpacity 
                            style={styles.attachButton}
                            onPress={messageText.trim() ? handleSend : undefined}
                        >
                            {messageText.trim() ? (
                                <Text style={styles.sendIcon}>✈</Text>
                            ) : (
                                <Text style={styles.attachIcon}>+</Text>
                            )}
                        </TouchableOpacity>
                        
                        <TextInput
                            style={styles.textInput}
                            placeholder="Сообщение..."
                            placeholderTextColor="#6b7280"
                            value={messageText}
                            onChangeText={setMessageText}
                            multiline
                        />
                        
                        {!messageText.trim() && (
                            <View style={styles.actionButtons}>
                                <TouchableOpacity style={styles.actionButton} onPress={handleStartRecording}>
                                    <Text style={styles.actionIcon}>🎤</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.actionButton} onPress={handleVideoCircle}>
                                    <Text style={styles.actionIcon}>📹</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </>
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
    
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'ios' ? 50 : 30,
        paddingBottom: 12,
        backgroundColor: '#0a0c10',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    
    backButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    
    backIcon: {
        fontSize: 24,
        color: '#2ab8fa',
    },
    
    headerInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    
    headerAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        marginRight: 12,
    },
    
    headerAvatarPlaceholder: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#2ab8fa',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    
    headerAvatarText: {
        fontSize: 20,
        color: '#ffffff',
        fontWeight: '600',
    },
    
    headerTextContainer: {
        flex: 1,
    },
    
    headerTitle: {
        fontSize: 18,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
    },
    
    headerSubtitle: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
        marginTop: 2,
    },
    
    menuButton: {
        padding: 8,
        marginLeft: 8,
    },
    
    burgerIcon: {
        width: 20,
        height: 14,
        justifyContent: 'space-between',
    },
    
    burgerLine: {
        width: 20,
        height: 2,
        backgroundColor: '#ffffff',
        borderRadius: 1,
    },
    
    messagesContainer: {
        paddingHorizontal: 16,
        paddingVertical: 16,
    },
    
    messageRow: {
        flexDirection: 'row',
        marginBottom: 12,
    },
    
    messageRowOwn: {
        justifyContent: 'flex-end',
    },
    
    messageRowOther: {
        justifyContent: 'flex-start',
    },
    
    messageAvatar: {
        marginRight: 8,
        alignSelf: 'flex-end',
        marginBottom: 4,
    },
    
    messageAvatarImage: {
        width: 32,
        height: 32,
        borderRadius: 16,
    },
    
    messageBubble: {
        maxWidth: '75%',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 18,
    },
    
    messageBubbleOwn: {
        backgroundColor: '#2ab8fa',
        borderBottomRightRadius: 4,
    },
    
    messageBubbleOther: {
        backgroundColor: '#14181f',
        borderBottomLeftRadius: 4,
    },
    
    messageSender: {
        fontSize: 12,
        color: '#2ab8fa',
        marginBottom: 4,
        fontFamily: 'MyCustomFont',
    },
    
    messageText: {
        fontSize: 15,
        lineHeight: 20,
        fontFamily: 'MyCustomFont',
    },
    
    messageTextOwn: {
        color: '#ffffff',
    },
    
    messageTextOther: {
        color: '#ffffff',
    },
    
    messageTime: {
        fontSize: 10,
        marginTop: 4,
        alignSelf: 'flex-end',
    },
    
    messageTimeOwn: {
        color: 'rgba(255, 255, 255, 0.7)',
    },
    
    messageTimeOther: {
        color: '#6b7280',
    },
    
    dateSeparator: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 16,
    },
    
    dateLine: {
        flex: 1,
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    
    dateText: {
        fontSize: 12,
        color: '#6b7280',
        marginHorizontal: 12,
        fontFamily: 'MyCustomFont',
    },
    
    voiceMessage: {
        flexDirection: 'row',
        alignItems: 'center',
        minWidth: 150,
    },
    
    voicePlayButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    
    voicePlayIcon: {
        fontSize: 12,
        color: '#ffffff',
    },
    
    voiceWaveform: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        flex: 1,
    },
    
    voiceBar: {
        width: 3,
        backgroundColor: '#ffffff',
        borderRadius: 1.5,
    },
    
    voiceDuration: {
        fontSize: 12,
        color: '#6b7280',
        marginLeft: 8,
    },
    
    videoMessage: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    
    videoIcon: {
        fontSize: 20,
    },
    
    videoText: {
        fontSize: 14,
        color: '#ffffff',
    },
    
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#14181f',
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.05)',
    },
    
    attachButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 8,
    },
    
    attachIcon: {
        fontSize: 24,
        color: '#2ab8fa',
    },
    
    sendIcon: {
        fontSize: 20,
        color: '#2ab8fa',
        transform: [{ rotate: '45deg' }],
    },
    
    textInput: {
        flex: 1,
        backgroundColor: '#0a0c10',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 15,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        maxHeight: 100,
    },
    
    actionButtons: {
        flexDirection: 'row',
        marginLeft: 8,
        gap: 8,
    },
    
    actionButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    
    actionIcon: {
        fontSize: 22,
    },
    
    recordingContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#0a0c10',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    
    recordingCancel: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#ff4444',
        justifyContent: 'center',
        alignItems: 'center',
    },
    
    recordingCancelText: {
        fontSize: 16,
        color: '#ffffff',
    },
    
    recordingIndicator: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    
    recordingDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#ff4444',
    },
    
    recordingText: {
        fontSize: 16,
        color: '#ffffff',
        fontFamily: 'MyCustomFont',
    },
    
    recordingSend: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: '#2ab8fa',
        justifyContent: 'center',
        alignItems: 'center',
    },
    
    recordingSendText: {
        fontSize: 18,
        color: '#ffffff',
    },
});
