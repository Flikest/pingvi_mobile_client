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
import { Image, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useUsersInChat } from "../../../store/useUsersInChat";
import { BurgerMenuChat } from '../dropdown/DropdownChat';
import { ImageView } from '../imageView/imageView';

export function HeaderFormation(props: {
    type: "channel" | "group" | "personal_chat";
    community: PersonalChat | Group | Channel;
    topic?: Topic | null;
    permission?: string;
    CURRENT_USER_ID: string;
    openChatInfo: () => void
    onBack?: () => void;
    onOpenTopics?: () => void;
    // Добавляем колбэки для меню
    onSearch?: () => void;
    onSettings?: () => void;
    onClearChat?: () => void;
    onDeleteChannel?: () => void;
    onBlock?: () => void;
    onDeleteChat?: () => void;
}) {
    const [imageViewerVisible, setImageViewerVisible] = useState<boolean>(false);
    const usersInChat = useUsersInChat((state) => state.membersInChat);

    const [dropdownVisible, setDropdownVisible] = useState<boolean>(false)

    const getChannelName = () => {
        if (props.type === "channel") {
            const channel = props.community as Channel;
            return channel.name;
        }
        if (props.type === "group") {
            const group = props.community as Group;
            return group.name;
        }
        if (props.type === "personal_chat") {
            const personalChat = props.community as PersonalChat;
            const otherUser = usersInChat.get(personalChat.user_id);
            return (otherUser as PersonalChat)?.name || personalChat.user_id;
        }
        return "Chat";
    };

    const getHeaderName = () => {
        const name = getChannelName();
        if (!name) return name;
        
        const isChannel = props.type === "channel";
        const maxLength = isChannel ? 15 : 14;

        if (isChannel) {
          return name;
        }      
        
        if (name.length <= maxLength) {
          return name;
        }
      
        return name.substring(0, maxLength - 3) + "...";
    };
    const getAvatar = () => {
        if (props.type === "channel") {
            const channel = props.community as Channel;
            return channel.icon_urls;
        }
        if (props.type === "group") {
            const group = props.community as Group;
            return group.avatar_links;
        }
        if (props.type === "personal_chat") {
            const personalChat = props.community as PersonalChat;
            return personalChat.avatar[0];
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
                        onPress={props.openChatInfo}
                    >
                        <View style={styles.headerInfo}>
                            <Text style={styles.headerTitle} numberOfLines={1}>{getHeaderName()}</Text>
                            {props.type === "channel" && props.topic && props.topic.topic_type === "text" && (
                                <Text style={styles.topicName} numberOfLines={1}>
                                    <AntDesign name="message" size={13} color="white" />
                                    {` ${props.topic.name}`}
                                </Text>
                            )}

                            {props.type === "channel" && props.topic && props.topic.topic_type === "voice" && (
                                <Text style={styles.topicName} numberOfLines={1}>
                                   <FontAwesome name="microphone" size={13} color="white"  />
                                    {` ${props.topic.name}`}
                                </Text>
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
                            <Feather name="video" size={21} color="#ffff" />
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

            {/* Рендерим меню как overlay поверх всего */}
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
    
    headerInfo: {
        flex: 1,
        justifyContent: 'center',
    },
    
    headerTitle: {
        fontSize: 16,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
        letterSpacing: 0.3,
    },
    
    topicName: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
        letterSpacing: 0.2,
        marginTop: 2,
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
