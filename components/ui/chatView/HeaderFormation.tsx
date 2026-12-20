import { Channel } from '@/dto/channels';
import { Group } from '@/dto/group';
import { PersonalChat } from '@/dto/personalChat';
import { Topic } from '@/dto/topics';
import { Ionicons } from '@expo/vector-icons';
import AntDesign from '@expo/vector-icons/AntDesign';
import Entypo from '@expo/vector-icons/Entypo';
import Feather from '@expo/vector-icons/Feather';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import React, { useState } from "react";
import {
    ActivityIndicator,
    Image,
    Pressable,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from "react-native";
import { useUsersInChat } from "../../../store/useUsersInChat";
import { BurgerMenuChat } from '../dropdown/DropdownChat';
import { ImageView } from '../imageView/imageView';

const truncateText = (text: string | undefined, maxLength: number) => {
    if (!text) return "";
    if (text.length <= maxLength) return text;
    return text.slice(0, maxLength - 3) + "...";
};

export function HeaderFormation(props: {
    type: "channel" | "group" | "personal_chat";
    community: PersonalChat | Group | Channel;
    topic?: Topic | null;
    isSyncing?: boolean;
    permission?: string;
    CURRENT_USER_ID: string;
    openChatInfo: () => void;
    onBack?: () => void;
    onOpenTopics?: () => void;
    onSearch?: () => void;
    onSettings?: () => void;
    onClearChat?: () => void;
    onDeleteChannel?: () => void;
    onBlock?: () => void;
    onDeleteChat?: () => void;
}) {
    const [imageViewerVisible, setImageViewerVisible] = useState<boolean>(false);
    const usersInChat = useUsersInChat((state) => state.membersInChat);
    const [dropdownVisible, setDropdownVisible] = useState<boolean>(false);
    const { width: screenWidth } = useWindowDimensions();

    // Вычитаем ширину отступов (32), кнопки назад (40), аватарки (60) и правых иконок (~90)
    const maxTextContainerWidth = Math.max(100, screenWidth - 225);

    const getName = () => {
        if (props.type === "channel") {
            return (props.community as Channel).name;
        }
        if (props.type === "group") {
            return (props.community as Group).name;
        }
        if (props.type === "personal_chat") {
            const personalChat = props.community as PersonalChat;
            const otherUser = usersInChat.get(personalChat.user_id);
            return (otherUser as PersonalChat)?.name || personalChat.user_id;
        }
        return "Chat";
    };

    const getHeaderName = () => {
        const name = getName();
        // Для канала справа 2 иконки, места чуть больше (16 символов), для чатов справа 3 иконки (13 символов)
        const maxLength = props.type === "channel" ? 16 : 13;
        return truncateText(name, maxLength);
    };

    const getTopicName = () => {
        return truncateText(props.topic?.name, 18);
    };

    const getAvatar = () => {
        if (props.type === "channel") {
            return (props.community as Channel).icon_urls;
        }
        if (props.type === "group") {
            return (props.community as Group).avatar_links;
        }
        if (props.type === "personal_chat") {
            return (props.community as PersonalChat).avatar[0];
        }
        return "";
    };

    const avatarUrl = getAvatar();
    const imageUrl = Array.isArray(avatarUrl) ? avatarUrl[0] : avatarUrl;

    return (
        <>
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => props.onBack?.()}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="chevron-back" size={26} color="#ffffff" />
                    </TouchableOpacity>

                    <Pressable onPress={() => setImageViewerVisible(true)}>
                        <View style={styles.avatarWrapper}>
                            <Image
                                source={{ uri: imageUrl }}
                                style={styles.avatar}
                            />
                        </View>
                    </Pressable>

                    <TouchableOpacity
                        style={[styles.headerInfoTouchable, { maxWidth: maxTextContainerWidth }]}
                        onPress={props.openChatInfo}
                        activeOpacity={0.7}
                    >
                        <View style={styles.headerInfo}>
                            {props.isSyncing ? (
                                <View style={styles.syncRow}>
                                    <ActivityIndicator size="small" color="#4ecdc4" />
                                    <Text
                                        style={styles.syncTitle}
                                        numberOfLines={1}
                                        ellipsizeMode="tail"
                                    >
                                        Synchronization...
                                    </Text>
                                </View>
                            ) : (
                                <Text
                                    style={styles.headerTitle}
                                    numberOfLines={1}
                                    ellipsizeMode="tail"
                                >
                                    {getHeaderName()}
                                </Text>
                            )}

                            {props.type === "channel" && props.topic && props.topic.topic_type === "text" && (
                                <View style={styles.topicRow}>
                                    <AntDesign name="message" size={13} color="#6b7280" style={styles.topicIcon} />
                                    <Text
                                        style={styles.topicName}
                                        numberOfLines={1}
                                        ellipsizeMode="tail"
                                    >
                                        {getTopicName()}
                                    </Text>
                                </View>
                            )}

                            {props.type === "channel" && props.topic && props.topic.topic_type === "voice" && (
                                <View style={styles.topicRow}>
                                    <FontAwesome name="microphone" size={13} color="#6b7280" style={styles.topicIcon} />
                                    <Text
                                        style={styles.topicName}
                                        numberOfLines={1}
                                        ellipsizeMode="tail"
                                    >
                                        {getTopicName()}
                                    </Text>
                                </View>
                            )}

                            {props.type === "personal_chat" && (
                                <View style={styles.statusContainer}>
                                    <View style={styles.onlineDot} />
                                    <Text style={styles.userStatus}>online</Text>
                                </View>
                            )}
                        </View>
                    </TouchableOpacity>
                </View>

                <View style={styles.headerRight}>
                    {props.type !== "channel" ? (
                        <TouchableOpacity style={styles.headerIconButtonTransparent}>
                            <Ionicons name="call" size={21} color="#ffffff" />
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity
                            style={styles.headerIconButtonTransparent}
                            onPress={props.onOpenTopics}
                        >
                            <Ionicons name="layers" size={21} color="#ffffff" />
                        </TouchableOpacity>
                    )}

                    {props.type !== "channel" ? (
                        <TouchableOpacity style={styles.headerIconButtonTransparent}>
                            <Feather name="video" size={21} color="#ffffff" />
                        </TouchableOpacity>
                    ) : null}

                    <TouchableOpacity
                        style={styles.headerIconButtonTransparent}
                        onPress={() => setDropdownVisible(!dropdownVisible)}
                    >
                        <Entypo name="menu" size={24} color="white" />
                    </TouchableOpacity>
                </View>
            </View>

            {dropdownVisible && (
                <View style={styles.dropdownOverlay}>
                    <BurgerMenuChat
                        communityType={props.type}
                        onSearch={props.onSearch}
                        onSettings={props.onSettings}
                        onClearChat={props.onClearChat}
                        onDeleteChannel={props.onDeleteChannel}
                        onBlock={props.onBlock}
                        onDeleteChat={props.onDeleteChat}
                        onClose={() => setDropdownVisible(false)}
                    />
                </View>
            )}

            <ImageView
                urls={[imageUrl]}
                visible={imageViewerVisible}
                onClose={() => setImageViewerVisible(false)}
            />
        </>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 30,
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#181b22',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(78, 205, 196, 0.1)',
        elevation: 5,
        zIndex: 1,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        minWidth: 0,
        marginRight: 8,
    },
    backButton: {
        width: 32,
        height: 48,
        marginLeft: -6,
        marginRight: 8,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'transparent',
    },
    avatarWrapper: {
        position: 'relative',
        marginRight: 12,
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        borderWidth: 2,
        borderColor: '#00e1ff',
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
    },
    headerInfoTouchable: {
        flex: 1,
        minWidth: 0,
    },
    headerInfo: {
        flex: 1,
        minWidth: 0,
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 16,
        lineHeight: 20,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
        letterSpacing: 0.3,
        includeFontPadding: false,
        textAlignVertical: 'bottom',
    },
    syncRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    syncTitle: {
        fontSize: 15,
        lineHeight: 20,
        fontFamily: 'MyCustomFont',
        color: '#8e8e93',
        fontWeight: '600',
        letterSpacing: 0.2,
        includeFontPadding: false,
    },
    topicName: {
        flex: 1,
        fontSize: 13,
        lineHeight: 16,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
        letterSpacing: 0.2,
        includeFontPadding: false,
        textAlignVertical: 'bottom',
    },
    topicRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 2,
        minWidth: 0,
    },
    topicIcon: {
        marginRight: 5,
    },
    statusContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    onlineDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#4ecdc4',
        marginRight: 6,
        shadowColor: '#4ecdc4',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 3,
    },
    userStatus: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        letterSpacing: 0.2,
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        flexShrink: 0,
    },
    headerIconButtonTransparent: {
        padding: 2,
        borderRadius: 0,
        backgroundColor: 'transparent',
        borderWidth: 0,
        borderColor: 'transparent',
    },
    dropdownOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 999,
    },
});
