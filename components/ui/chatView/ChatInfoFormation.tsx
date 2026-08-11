import { Ionicons } from '@expo/vector-icons';
import { BlurView } from '@react-native-community/blur';
import React, { useRef, useState } from 'react';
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
import { Channel, Group, PersonalChat, User } from '../../../dto/messenger';
import { formatMessageTime } from '../../../shared/timeFormat';
import { useChannelMembers } from '../../../store/useChannelMembers';
import { useUsersInChat } from '../../../store/useUsersInChat';
import { CURRENT_USER_ID } from './types';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const HEADER_HEIGHT = SCREEN_WIDTH * 0.8;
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
    isInteractUsers: boolean
    onlineCount?: number;
    onGoToChat?: () => void;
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
    onGoToChat
}: ChatInfoFormationProps) {
    const insets = useSafeAreaInsets();
    const scrollY = useRef(new Animated.Value(0)).current;
    const [selectedMedia, setSelectedMedia] = useState<string | null>(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [activeTab, setActiveTab] = useState<TabType>('members');
    
    const usersInChat = useUsersInChat((state) => state.usersInChat);
    const getMemberRole = useChannelMembers((state) => state.getMemberRole);
    const channelMembers = useChannelMembers((state) => state.channelMembers);

    // Моковые данные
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

    const getOtherUser = (): User | null => {
        if (type === 'personal_chat') {
            const otherUser = Array.from(usersInChat.entries()).find(([id]) => id !== CURRENT_USER_ID);
            return otherUser?.[1] || null;
        }
        return null;
    };

    const getHeaderInfo = () => {
        if (type === 'personal_chat') {
            const user = getOtherUser();
            return {
                name: user?.name || 'User',
                avatar: user?.avatar?.[0] || null,
                subtitle: user?.last_time_entered || 'Online',
                isOnline: true
            };
        }
        if (type === 'group') {
            const group = community as Group;
            return {
                name: group.name || 'Group',
                avatar: group.avatar_links?.[0] || null,
                subtitle: `${usersInChat.size} members`,
                isOnline: onlineCount > 0
            };
        }
        const channel = community as Channel;
        return {
            name: channel.name || 'Channel',
            avatar: channel.icon_url || null,
            subtitle: channel.description || '',
            isOnline: onlineCount > 0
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

    const renderHeader = () => (
        <Animated.View style={[styles.header, { transform: [{ scale: headerScale }] }]}>
            {headerInfo.avatar ? (
                <Image source={{ uri: headerInfo.avatar }} style={styles.headerImage} />
            ) : (
                <View style={[styles.headerImage, styles.avatarPlaceholder]}>
                    <Text style={styles.avatarText}>{headerInfo.name.charAt(0).toUpperCase()}</Text>
                </View>
            )}
            <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]} />
            
            <View style={styles.headerContent}>
                <Text style={styles.name}>{headerInfo.name}</Text>
                <View style={styles.subtitleContainer}>
                    <View style={[styles.dot, headerInfo.isOnline && styles.onlineDot]} />
                    <Text style={styles.subtitle}>{headerInfo.subtitle}</Text>
                    {headerInfo.isOnline && type !== 'personal_chat' && (
                        <Text style={styles.onlineCount}>• {onlineCount} online</Text>
                    )}
                </View>
            </View>
        </Animated.View>
    );

    const renderActions = () => (
        <View style={styles.actionsContainer}>
            {type !== 'personal_chat' && (
                <ActionButton icon="notifications-off-outline" label="Mute" onPress={onMute} />
            )}
            {type === 'group' && (
                <ActionButton icon="create-outline" label="Edit" onPress={onEdit} />
            )}
            <ActionButton icon="trash-outline" label="Clear" onPress={onClearHistory} danger />
            {type !== 'personal_chat' && (
                <ActionButton icon="exit-outline" label="Leave" onPress={onLeave} danger />
            )}
            {type === 'personal_chat' && onGoToChat && (
                <ActionButton icon="chatbubble-outline" label="Chat" onPress={onGoToChat} primary />
            )}
        </View>
    );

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
                            {tab === 'members' && ` (${getMemberCount()})`}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
        );
    };

    const getMemberCount = () => {
        if (type === 'personal_chat') return 1;
        return usersInChat.size;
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

    const renderMembers = () => {
        const members = type === 'personal_chat' 
            ? [getOtherUser()].filter((user): user is User => user !== null)
            : Array.from(usersInChat.values());

        if (members.length === 0) return null;

        return (
            <View style={styles.section}>
                {members.map((user) => {
                    const roleInfo = getUserRoleDisplay(user.id);
                    const isMember = channelMembers.get(user.id);
                    
                    return (
                        <View key={user.id} style={styles.memberItem}>
                            {user.avatar?.[0] ? (
                                <Image source={{ uri: user.avatar[0] }} style={styles.memberAvatar} />
                            ) : (
                                <View style={[styles.memberAvatar, styles.memberAvatarPlaceholder]}>
                                    <Text style={styles.memberAvatarText}>{user.name?.charAt(0) || '?'}</Text>
                                </View>
                            )}
                            <View style={styles.memberInfo}>
                                <View style={styles.memberNameRow}>
                                    <Text style={styles.memberName}>{user.name}</Text>
                                    {isMember?.is_muted && (
                                        <Ionicons name="volume-mute-outline" size={14} color="#888" />
                                    )}
                                </View>
                                <Text style={styles.memberStatus}>
                                    {`${formatMessageTime(user.last_time_entered)}`}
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
                            {type === 'personal_chat' && onGoToChat && (
                                <TouchableOpacity 
                                    style={styles.goToChatButton}
                                    onPress={onGoToChat}
                                >
                                    <Ionicons name="arrow-forward" size={20} color="#2a7fff" />
                                </TouchableOpacity>
                            )}
                        </View>
                    );
                })}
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

    const renderPersonalInfo = () => {
        const user = getOtherUser();
        if (!user) return null;

        const fields = [
            { label: 'ID', value: user.id },
            { label: 'Email', value: user.email },
            { label: 'Phone', value: user.phone_number },
            { label: 'Created', value: new Date(user.created_at).toLocaleDateString() },
        ];

        return (
            <View style={styles.personalInfo}>
                {fields.map((field, index) => (
                    <View key={index} style={styles.infoRow}>
                        <Text style={styles.infoLabel}>{field.label}</Text>
                        <Text style={styles.infoValue}>{field.value || 'Not specified'}</Text>
                    </View>
                ))}
                
                {onGoToChat && (
                    <TouchableOpacity 
                        style={styles.goToChatFullButton}
                        onPress={onGoToChat}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="chatbubble-outline" size={20} color="#fff" />
                        <Text style={styles.goToChatFullText}>Go to Chat</Text>
                        <Ionicons name="arrow-forward" size={18} color="#fff" />
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    const renderContent = () => {
        if (type === 'personal_chat') {
            return renderPersonalInfo();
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

// Вспомогательный компонент для кнопок действий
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
        fontSize: 80,
        fontWeight: '700',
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
    onlineCount: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 14,
        marginLeft: 8,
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
        paddingVertical: 10,
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(255,255,255,0.05)',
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
    youBadge: {
        backgroundColor: '#2a7fff',
        paddingHorizontal: 6,
        paddingVertical: 1,
        borderRadius: 6,
    },
    youBadgeText: {
        color: '#fff',
        fontSize: 8,
        fontWeight: '600',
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
    goToChatButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(42, 127, 255, 0.12)',
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 8,
    },
    goToChatFullButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: 'rgba(42, 127, 255, 0.15)',
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 20,
        marginTop: 16,
        borderWidth: 1,
        borderColor: 'rgba(42, 127, 255, 0.2)',
    },
    goToChatFullText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        letterSpacing: 0.3,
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
    personalInfo: {
        backgroundColor: '#1a1a1a',
        borderRadius: 16,
        padding: 16,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 10,
        borderBottomWidth: 0.5,
        borderBottomColor: 'rgba(255,255,255,0.05)',
    },
    infoLabel: {
        color: '#888',
        fontSize: 13,
    },
    infoValue: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '500',
        maxWidth: '60%',
        textAlign: 'right',
    },
    iconButton: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
