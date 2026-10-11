import { Ionicons } from '@expo/vector-icons';
import { BlurView } from '@react-native-community/blur';
import React, { useEffect, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    Dimensions,
    Image,
    Linking,
    Modal,
    SafeAreaView,
    Share,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Channel, ChannelMember } from '@/dto/channels';
import { Group, GroupMember } from '@/dto/group';
import { PersonalChat } from '@/dto/personalChat';
import { User } from '@/dto/sso';
import { formatMessageTime } from '../../../shared/timeFormat';
import { useChannelMembers } from '../../../store/useChannelMembers';
import { useUsersInChat } from '../../../store/useUsersInChat';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const HEADER_HEIGHT = SCREEN_WIDTH * 0.9;
const COLLAPSED_HEADER_HEIGHT = 80;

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
    otherUser?: User | null;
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

export function ChatInfoFormation({
    visible,
    type,
    community,
    isInteractUsers,
    onClose,
    onEdit,
    onLeave,
    onMute,
    onClearHistory,
    onlineCount = 0,
    onGoToChat,
    onUserPress,
    otherUser: propOtherUser,
}: ChatInfoFormationProps) {
    const insets = useSafeAreaInsets();
    const scrollY = useRef(new Animated.Value(0)).current;
    const [selectedMedia, setSelectedMedia] = useState<string | null>(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [activeTab, setActiveTab] = useState<TabType>(type === 'personal_chat' ? 'media' : "members");
    const [displayUsers, setDisplayUsers] = useState<DisplayUser[]>([]);
    
    const getMemberRole = useChannelMembers((state) => state.getMemberRole);
    const members = useChannelMembers((state) => state.members);
    const usersInChat = useUsersInChat((state) => state.usersInChat);

    // Моковые данные для медиа, файлов и ссылок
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

    // Получение информации о пользователе из стора
    const getUserInfo = (userId: string): { name: string; avatar: string | null } => {
        const user = usersInChat.get(userId);
        if (user) {
            return {
                name: user.name || 'User',
                avatar: user.avatar?.[0] || null
            };
        }
        
        return {
            name: `User ${userId.slice(0, 8)}`,
            avatar: null
        };
    };

    // Обновляем список пользователей при изменении данных
    useEffect(() => {
        updateDisplayUsers();
    }, [type, propOtherUser, members, usersInChat, visible]);

    const updateDisplayUsers = () => {
        if (type === 'personal_chat') {
            if (propOtherUser) {
                setDisplayUsers([{
                    id: propOtherUser.id,
                    name: propOtherUser.name || 'User',
                    avatar: propOtherUser.avatar?.[0] || null,
                    last_time_entered: propOtherUser.last_time_entered
                }]);
            } else {
                setDisplayUsers([]);
            }
            return;
        }
        
        if (type === 'channel' || type === 'group') {
            const users: DisplayUser[] = [];
            members.forEach((member) => {
                const userInfo = getUserInfo(member.user_id);
                
                const baseUser: DisplayUser = {
                    id: member.user_id,
                    name: userInfo.name,
                    avatar: userInfo.avatar,
                    is_muted: member.is_muted,
                    last_time_entered: undefined
                };

                if ('role_id' in member) {
                    const channelMember = member as ChannelMember;
                    users.push({
                        ...baseUser,
                        name: channelMember.nickname || userInfo.name,
                        role_id: channelMember.role_id
                    });
                } else {
                    const groupMember = member as GroupMember;
                    users.push({
                        ...baseUser,
                        is_admin: groupMember.is_admin
                    });
                }
            });
            setDisplayUsers(users);
        }
    };

    const getHeaderInfo = () => {
        if (type === 'personal_chat') {
            const user = propOtherUser;
            return {
                name: user?.name || 'User',
                avatar: user?.avatar?.[0] || null,
                subtitle: user?.last_time_entered ? `Last seen ${formatMessageTime(user.last_time_entered)}` : 'Online',
                isOnline: true,
                userId: user?.id || ''
            };
        }
        if (type === 'group') {
            const group = community as Group;
            return {
                name: group.name || 'Group',
                avatar: group.avatar_links?.[0] || null,
                subtitle: `${displayUsers.length} members • ${onlineCount} online`,
                isOnline: onlineCount > 0,
                userId: ''
            };
        }
        const channel = community as Channel;
        return {
            name: channel.name || 'Channel',
            avatar: channel.icon_url || null,
            subtitle: `${displayUsers.length} members • ${onlineCount} online`,
            isOnline: onlineCount > 0,
            userId: ''
        };
    };

    const headerInfo = getHeaderInfo();

    const headerOpacity = scrollY.interpolate({
        inputRange: [HEADER_HEIGHT - COLLAPSED_HEADER_HEIGHT - 60, HEADER_HEIGHT - COLLAPSED_HEADER_HEIGHT - 20],
        outputRange: [0, 1],
        extrapolate: 'clamp',
    });

    const headerScale = scrollY.interpolate({
        inputRange: [0, HEADER_HEIGHT - COLLAPSED_HEADER_HEIGHT],
        outputRange: [1, 0.85],
        extrapolate: 'clamp',
    });

    const overlayOpacity = scrollY.interpolate({
        inputRange: [0, HEADER_HEIGHT - COLLAPSED_HEADER_HEIGHT - 50, HEADER_HEIGHT - COLLAPSED_HEADER_HEIGHT],
        outputRange: [0, 0, 0.3],
        extrapolate: 'clamp',
    });

    const renderFloatingHeader = () => (
        <Animated.View style={[styles.floatingHeader, { 
            paddingTop: insets.top + 8,
            opacity: headerOpacity 
        }]}>
            <TouchableOpacity onPress={onClose} style={styles.iconButton}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.floatingTitle} numberOfLines={1}>{headerInfo.name}</Text>
            <View style={styles.iconButton} />
        </Animated.View>
    );

    const renderHeader = () => {
        // Показываем кнопку Chat на аватарке только для личных чатов
        const showChatButton = type === 'personal_chat' && onGoToChat;

        return (
            <Animated.View style={[styles.header, { transform: [{ scale: headerScale }] }]}>
                <View style={styles.headerImageContainer}>
                    {headerInfo.avatar ? (
                        <Image source={{ uri: headerInfo.avatar }} style={styles.headerImage} />
                    ) : (
                        <View style={[styles.headerImage, styles.avatarPlaceholder]}>
                            <Text style={styles.avatarText}>{headerInfo.name.charAt(0).toUpperCase()}</Text>
                        </View>
                    )}
                    
                    {/* Кнопка Chat поверх аватарки для личных чатов */}
                    {showChatButton && (
                        <View style={styles.headerButtonsContainer}>
                            <TouchableOpacity 
                                style={styles.headerButton} 
                                onPress={onGoToChat}
                                activeOpacity={0.8}
                            >
                                <View style={styles.headerButtonInner}>
                                    <Ionicons name="chatbubble-outline" size={22} color="#fff" />
                                </View>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>
                
                <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]} />
                
                <View style={styles.headerContent}>
                    <Text style={styles.name}>{headerInfo.name}</Text>
                    <View style={styles.subtitleContainer}>
                        <View style={[styles.dot, headerInfo.isOnline && styles.onlineDot]} />
                        <Text style={styles.subtitle}>{headerInfo.subtitle}</Text>
                    </View>
                </View>
            </Animated.View>
        );
    };

    const renderActions = () => {
        // Для личных чатов показываем только Clear
        if (type === 'personal_chat') {
            return (
                <View style={styles.actionsContainer}>
                    <ActionButton icon="trash-outline" label="Clear" onPress={onClearHistory} danger />
                </View>
            );
        }

        // Для групп и каналов показываем все кнопки
        return (
            <View style={styles.actionsContainer}>
                <ActionButton icon="notifications-off-outline" label="Mute" onPress={onMute} />
                {onEdit && (
                    <ActionButton icon="create-outline" label="Edit" onPress={onEdit} />
                )}
                <ActionButton icon="trash-outline" label="Clear" onPress={onClearHistory} danger />
                <ActionButton icon="exit-outline" label="Leave" onPress={onLeave} danger />
            </View>
        );
    };

    const renderTabs = () => {
        const tabs: TabType[] = type === 'personal_chat' 
            ? ['media', 'files', 'links'] 
            : ['members', 'media', 'files', 'links'];

        return (
            <View style={styles.tabsContainer}>
                {tabs.map((tab) => (
                    <TouchableOpacity
                        key={tab}
                        style={[styles.tab, activeTab === tab && styles.activeTab]}
                        onPress={() => setActiveTab(tab)}
                    >
                        <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
                            {tab.charAt(0).toUpperCase() + tab.slice(1)}
                            {tab === 'members' && ` (${displayUsers.length})`}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
        );
    };

    const getUserRoleDisplay = (userId: string) => {
        if (type === 'personal_chat') return null;
        
        const role = getMemberRole(userId);
        if (!role) return null;
        
        return {
            name: role.Name || 'Member',
            color: role.Color || '#888'
        };
    };

    const handleUserPress = (user: DisplayUser) => {
        if (onUserPress) {
            onUserPress(user.id);
        } else {
            Alert.alert('User Profile', `Navigating to ${user.name || 'User'}'s profile`);
        }
    };

    const renderMemberItem = (user: DisplayUser) => {
        const roleInfo = getUserRoleDisplay(user.id);
        const isOnline = user.last_time_entered ? 
            Date.now() - new Date(user.last_time_entered).getTime() < 5 * 60 * 1000 : false;

        return (
            <TouchableOpacity 
                key={user.id} 
                style={styles.memberItem}
                onPress={() => handleUserPress(user)}
                activeOpacity={0.7}
            >
                {user.avatar ? (
                    <Image source={{ uri: user.avatar }} style={styles.memberAvatar} />
                ) : (
                    <View style={[styles.memberAvatar, styles.memberAvatarPlaceholder]}>
                        <Text style={styles.memberAvatarText}>{user.name?.charAt(0)?.toUpperCase() || '?'}</Text>
                    </View>
                )}
                <View style={styles.memberInfo}>
                    <View style={styles.memberNameRow}>
                        <Text style={styles.memberName}>{user.name || 'Unknown User'}</Text>
                        {user.is_muted && (
                            <Ionicons name="volume-mute-outline" size={14} color="#888" />
                        )}
                        {user.is_admin && (
                            <View style={styles.adminBadge}>
                                <Text style={styles.adminBadgeText}>Admin</Text>
                            </View>
                        )}
                        {isOnline && (
                            <View style={styles.onlineIndicator} />
                        )}
                    </View>
                    <Text style={styles.memberStatus}>
                        {isOnline ? 'Online now' : 
                            user.last_time_entered ? `Last seen ${formatMessageTime(user.last_time_entered)}` : 'Offline'}
                    </Text>
                </View>
                {roleInfo && type !== 'personal_chat' && (
                    <View style={[styles.roleBadge, { borderColor: roleInfo.color + '40' }]}>
                        <View style={[styles.roleDot, { backgroundColor: roleInfo.color }]} />
                        <Text style={[styles.roleText, { color: roleInfo.color }]}>
                            {roleInfo.name}
                        </Text>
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
            <View style={styles.section}>
                {displayUsers.map((user) => renderMemberItem(user))}
            </View>
        );
    };

    const renderMedia = () => (
        <View style={styles.section}>
            <View style={styles.mediaGrid}>
                {mediaItems.map((uri, index) => (
                    <TouchableOpacity
                        key={index}
                        style={styles.mediaItem}
                        onPress={() => { setSelectedMedia(uri); setModalVisible(true); }}
                    >
                        <Image source={{ uri }} style={styles.mediaThumbnail} />
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );

    const renderFiles = () => (
        <View style={styles.section}>
            {filesItems.map((file) => (
                <View key={file.id} style={styles.fileItem}>
                    <View style={styles.fileIconContainer}>
                        <Ionicons name={getFileIcon(file.icon)} size={24} color="#fff" />
                    </View>
                    <View style={styles.fileInfo}>
                        <Text style={styles.fileName} numberOfLines={1}>{file.name}</Text>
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
        <View style={styles.section}>
            {linksItems.map((link) => (
                <TouchableOpacity key={link.id} style={styles.linkItem} onPress={() => handleOpenLink(link.url)}>
                    <View style={styles.linkIconContainer}>
                        <Ionicons name="link" size={20} color="#fff" />
                    </View>
                    <View style={styles.linkInfo}>
                        <Text style={styles.linkTitle} numberOfLines={1}>{link.title}</Text>
                        <Text style={styles.linkDescription} numberOfLines={1}>{link.description}</Text>
                    </View>
                    <TouchableOpacity onPress={() => handleShare(link.url)}>
                        <Ionicons name="share-outline" size={20} color="#888" />
                    </TouchableOpacity>
                </TouchableOpacity>
            ))}
        </View>
    );

    const getFileIcon = (icon: string) => {
        const iconMap: { [key: string]: any } = {
            'document-text': 'document-text-outline',
            'image': 'image-outline',
            'document': 'document-outline',
            'videocam': 'videocam-outline',
        };
        return iconMap[icon] || 'document-outline';
    };

    const handleShare = async (content: string) => {
        try {
            await Share.share({
                message: content,
                title: 'Share',
            });
        } catch (error) {
            console.error('Error sharing:', error);
        }
    };

    const handleOpenLink = async (url: string) => {
        try {
            const canOpen = await Linking.canOpenURL(url);
            if (canOpen) {
                await Linking.openURL(url);
            } else {
                Alert.alert('Error', 'Cannot open this link');
            }
        } catch (error) {
            console.error('Error opening link:', error);
        }
    };

    const renderFullUserInfo = () => {
        const user = propOtherUser;
        if (!user || type !== 'personal_chat') return null;

        return (
            <View style={styles.userInfoCard}>
                {user.profile_status && (
                    <View style={styles.userInfoRow}>
                        <View style={styles.userInfoIconContainer}>
                            <Ionicons name="happy-outline" size={18} color="#2a7fff" />
                        </View>
                        <Text style={styles.userInfoLabel}>Status</Text>
                        <Text style={styles.userInfoValue}>{user.profile_status}</Text>
                    </View>
                )}

                {user.email && (
                    <View style={styles.userInfoRow}>
                        <View style={styles.userInfoIconContainer}>
                            <Ionicons name="mail-outline" size={18} color="#2a7fff" />
                        </View>
                        <Text style={styles.userInfoLabel}>Email</Text>
                        <Text style={styles.userInfoValue}>{user.email}</Text>
                    </View>
                )}

                {user.phone_number && (
                    <View style={styles.userInfoRow}>
                        <View style={styles.userInfoIconContainer}>
                            <Ionicons name="call-outline" size={18} color="#2a7fff" />
                        </View>
                        <Text style={styles.userInfoLabel}>Phone</Text>
                        <Text style={styles.userInfoValue}>{user.phone_number}</Text>
                    </View>
                )}

                {user.is_private && (
                    <View style={styles.privateBadgeContainer}>
                        <View style={styles.privateBadge}>
                            <Ionicons name="lock-closed-outline" size={16} color="#fff" />
                            <Text style={styles.privateBadgeText}>Private Profile</Text>
                        </View>
                        <Text style={styles.privateBadgeDescription}>
                            This user has a private profile. Only mutual contacts can see full information.
                        </Text>
                    </View>
                )}
            </View>
        );
    };

    const renderContent = () => {
        if (type === 'personal_chat') {
            return (
                <View style={styles.personalContent}>
                    {renderFullUserInfo()}
                    {renderTabs()}
                    {activeTab === 'media' && renderMedia()}
                    {activeTab === 'files' && renderFiles()}
                    {activeTab === 'links' && renderLinks()}
                </View>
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
        <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent>
            <SafeAreaView style={styles.container}>
                <StatusBar barStyle="light-content" />
                {renderFloatingHeader()}
                
                <Animated.ScrollView
                    style={styles.scrollView}
                    scrollEventThrottle={16}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: true }
                    )}
                    showsVerticalScrollIndicator={false}
                >
                    {renderHeader()}
                    
                    <View style={styles.content}>
                        {renderActions()}
                        {type !== 'personal_chat' && renderTabs()}
                        {renderContent()}
                    </View>
                </Animated.ScrollView>

                <Modal visible={modalVisible} transparent onRequestClose={() => setModalVisible(false)}>
                    <BlurView style={StyleSheet.absoluteFill} blurType="dark" blurAmount={20} />
                    <TouchableOpacity style={styles.modalClose} onPress={() => setModalVisible(false)}>
                        <Ionicons name="close" size={30} color="#fff" />
                    </TouchableOpacity>
                    {selectedMedia && (
                        <Image source={{ uri: selectedMedia }} style={styles.modalImage} resizeMode="contain" />
                    )}
                </Modal>
            </SafeAreaView>
        </Modal>
    );
}

const ActionButton = ({ icon, label, onPress, danger, primary }: any) => (
    <TouchableOpacity style={styles.actionButton} onPress={onPress}>
        <View style={[
            styles.actionIcon, 
            danger && styles.dangerIcon,
            primary && styles.primaryIcon
        ]}>
            <Ionicons 
                name={icon} 
                size={20} 
                color={danger ? '#FF6B6B' : primary ? '#2a7fff' : '#fff'} 
            />
        </View>
        <Text style={[
            styles.actionLabel, 
            danger && styles.dangerText,
            primary && styles.primaryText
        ]}>{label}</Text>
    </TouchableOpacity>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0c10',
    },
    scrollView: {
        flex: 1,
    },
    floatingHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingBottom: 12,
        backgroundColor: 'rgba(10, 12, 16, 0.85)',
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(42, 42, 42, 0.5)',
        zIndex: 100,
    },
    floatingTitle: {
        color: '#fff',
        fontSize: 17,
        fontWeight: '600',
        flex: 1,
        textAlign: 'center',
    },
    header: {
        width: '100%',
        height: HEADER_HEIGHT,
        backgroundColor: '#1a1a1a',
        position: 'relative',
        overflow: 'hidden',
    },
    headerImageContainer: {
        width: '100%',
        height: '100%',
        position: 'relative',
    },
    headerImage: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    avatarPlaceholder: {
        backgroundColor: '#2a2a2a',
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: '#fff',
        fontSize: 100,
        fontWeight: '700',
    },
    headerButtonsContainer: {
        position: 'absolute',
        bottom: 24,
        right: 24,
        flexDirection: 'row',
        gap: 12,
        zIndex: 10,
    },
    headerButton: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 4,
    },
    headerButtonInner: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    headerContent: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        paddingBottom: 24,
    },
    name: {
        color: '#fff',
        fontSize: 32,
        fontWeight: '700',
        marginBottom: 4,
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    subtitleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#666',
        marginRight: 8,
    },
    onlineDot: {
        backgroundColor: '#4CAF50',
        shadowColor: '#4CAF50',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 4,
    },
    subtitle: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 15,
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 3,
    },
    actionsContainer: {
        flexDirection: 'row',
        gap: 12,
        paddingVertical: 16,
        paddingHorizontal: 4,
        marginBottom: 8,
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(255,255,255,0.06)',
        flexWrap: 'wrap',
    },
    actionButton: {
        alignItems: 'center',
        gap: 4,
        minWidth: 60,
    },
    actionIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.08)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    dangerIcon: {
        backgroundColor: 'rgba(255,107,107,0.12)',
        borderColor: 'rgba(255,107,107,0.15)',
    },
    primaryIcon: {
        backgroundColor: 'rgba(42, 127, 255, 0.12)',
        borderColor: 'rgba(42, 127, 255, 0.15)',
    },
    actionLabel: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 11,
        fontWeight: '500',
    },
    dangerText: {
        color: '#FF6B6B',
    },
    primaryText: {
        color: '#2a7fff',
    },
    content: {
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 40,
    },
    section: {
        marginBottom: 8,
    },
    tabsContainer: {
        flexDirection: 'row',
        paddingBottom: 16,
        marginBottom: 8,
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(255,255,255,0.06)',
        flexWrap: 'wrap',
    },
    tab: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        marginRight: 8,
        marginBottom: 4,
        borderRadius: 20,
        backgroundColor: 'transparent',
    },
    activeTab: {
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    tabText: {
        color: '#888',
        fontSize: 14,
        fontWeight: '500',
    },
    activeTabText: {
        color: '#fff',
    },
    memberItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(255,255,255,0.05)',
        paddingHorizontal: 4,
        borderRadius: 8,
    },
    memberAvatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        marginRight: 12,
    },
    memberAvatarPlaceholder: {
        backgroundColor: '#2a2a2a',
        justifyContent: 'center',
        alignItems: 'center',
    },
    memberAvatarText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
    },
    memberInfo: {
        flex: 1,
    },
    memberNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        flexWrap: 'wrap',
    },
    memberName: {
        color: '#fff',
        fontSize: 15,
        fontWeight: '500',
    },
    memberStatus: {
        color: '#888',
        fontSize: 12,
        marginTop: 1,
    },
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
    roleDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },
    roleText: {
        fontSize: 10,
        fontWeight: '600',
        color: '#888',
    },
    adminBadge: {
        backgroundColor: '#2a7fff',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
    },
    adminBadgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '600',
    },
    onlineIndicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#4CAF50',
    },
    mediaGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    mediaItem: {
        width: (SCREEN_WIDTH - 48) / 3,
        aspectRatio: 1,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: '#1a1a1a',
    },
    mediaThumbnail: {
        width: '100%',
        height: '100%',
    },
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
        borderRadius: 8,
        backgroundColor: '#2a2a2a',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    fileInfo: {
        flex: 1,
        marginRight: 8,
    },
    fileName: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '500',
    },
    fileSize: {
        color: '#888',
        fontSize: 12,
        marginTop: 1,
    },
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
        borderRadius: 8,
        backgroundColor: '#2a2a2a',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    linkInfo: {
        flex: 1,
        marginRight: 8,
    },
    linkTitle: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '500',
    },
    linkDescription: {
        color: '#888',
        fontSize: 12,
        marginTop: 1,
    },
    modalClose: {
        position: 'absolute',
        top: 40,
        right: 20,
        zIndex: 1,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalImage: {
        width: SCREEN_WIDTH * 0.9,
        height: SCREEN_HEIGHT * 0.7,
        borderRadius: 16,
        alignSelf: 'center',
    },
    personalContent: {
        marginTop: 8,
    },
    userInfoCard: {
        backgroundColor: '#1a1a1a',
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },
    userInfoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(255,255,255,0.05)',
    },
    userInfoIconContainer: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: 'rgba(42, 127, 255, 0.12)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    userInfoLabel: {
        color: '#888',
        fontSize: 13,
        fontWeight: '500',
        width: 60,
    },
    userInfoValue: {
        color: '#d0d0d0',
        fontSize: 13,
        flex: 1,
        marginLeft: 8,
    },
    privateBadgeContainer: {
        marginTop: 12,
        padding: 12,
        backgroundColor: 'rgba(255, 107, 107, 0.08)',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 107, 107, 0.15)',
    },
    privateBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 6,
    },
    privateBadgeText: {
        color: '#FF6B6B',
        fontSize: 14,
        fontWeight: '600',
    },
    privateBadgeDescription: {
        color: '#888',
        fontSize: 12,
        lineHeight: 18,
    },
    iconButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyState: {
        padding: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyStateText: {
        color: '#888',
        fontSize: 16,
        marginTop: 12,
    },
});
