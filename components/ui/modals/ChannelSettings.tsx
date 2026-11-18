import { ChannelMember } from "@/dto/channels";
import { Directory } from "@/dto/directory";
import { Role } from "@/dto/roles";
import { Topic } from "@/dto/topics";
import Feather from '@expo/vector-icons/Feather';
import { useMemo, useState } from "react";
import {
    Alert,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";

/**
 * Битовая маска разрешений на весь канал:
 * [0] - 0000001 - взаимодействие с пользователями (добавить/удалить)
 * [1] - 0000010 - выдавать/забирать роли
 * [2] - 0000100 - взаимодействие с каналом (обновить/удалить)
 * [3] - 0001000 - писать сообщения в канал
 * [4] - 0010000 - создавать/удалять/обновлять роли + вложенности
 * [5] - 0100000 - взаимодействие с топиками
 * [6] - 1000000 - участвовать в топиках
 */
const PERM = {
    MANAGE_MEMBERS: 1 << 0,   // 1
    MANAGE_ROLES: 1 << 1,     // 2
    MANAGE_CHANNEL: 1 << 2,   // 4
    SEND_MESSAGES: 1 << 3,    // 8
    MANAGE_ROLES_HIERARCHY: 1 << 4, // 16
    MANAGE_TOPICS: 1 << 5,    // 32
    PARTICIPATE_TOPICS: 1 << 6, // 64
} as const;

const hasPermission = (mask: string | number, bit: number): boolean => {
    const n = typeof mask === 'string' ? parseInt(mask, 10) : mask;
    if (Number.isNaN(n)) return false;
    return (n & bit) === bit;
};

type SettingsTab = 'topics' | 'directories' | 'roles' | 'members' | 'general';

export function ChannelSettings(props: {
    visible: boolean;
    onClose: () => void;
    avatars: string[];
    topics: Topic[];
    directorys: Directory[];
    members: ChannelMember[];
    roles: Role[];
    permissions: string;
    channelName?: string;
    channelDescription?: string;
}) {
    const {
        visible,
        onClose,
        avatars,
        topics,
        directorys,
        members,
        roles,
        permissions,
        channelName = 'Channel',
        channelDescription = '',
    } = props;

    const [activeTab, setActiveTab] = useState<SettingsTab>('topics');
    const [topicMenuId, setTopicMenuId] = useState<string | null>(null);
    const [directoryMenuId, setDirectoryMenuId] = useState<string | null>(null);
    const [roleMenuId, setRoleMenuId] = useState<string | null>(null);
    const [memberMenuId, setMemberMenuId] = useState<string | null>(null);

    // ---- Состояние редактирования канала ----
    const [draftName, setDraftName] = useState(channelName);
    const [draftDescription, setDraftDescription] = useState(channelDescription);
    const [draftAvatar, setDraftAvatar] = useState<string | null>(avatars[0] ?? null);

    // ---- Разрешения ----
    const canManageMembers = useMemo(
        () => hasPermission(permissions, PERM.MANAGE_MEMBERS),
        [permissions],
    );
    const canManageRoles = useMemo(
        () => hasPermission(permissions, PERM.MANAGE_ROLES_HIERARCHY) || hasPermission(permissions, PERM.MANAGE_ROLES),
        [permissions],
    );
    const canManageChannel = useMemo(
        () => hasPermission(permissions, PERM.MANAGE_CHANNEL),
        [permissions],
    );
    const canManageTopics = useMemo(
        () => hasPermission(permissions, PERM.MANAGE_TOPICS),
        [permissions],
    );

    // ============================================================
    // TODO: ЗАГЛУШКИ — ЗАМЕНИТЬ НА РЕАЛЬНУЮ ИНТЕГРАЦИЮ С БЭКЕНДОМ
    // ============================================================

    // ---------- Топики ----------
    const handleCreateTopic = () => {
        Alert.alert('Create topic', 'Здесь будет форма создания топика.');
    };

    const handleUpdateTopic = (topic: Topic) => {
        Alert.alert('Update topic', `Обновление топика "${topic.name}".`);
        setTopicMenuId(null);
    };

    const handleDeleteTopic = (topic: Topic) => {
        Alert.alert(
            'Delete topic',
            `Удалить топик "${topic.name}"?`,
            [
                { text: 'Cancel', style: 'cancel', onPress: () => setTopicMenuId(null) },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                        setTopicMenuId(null);
                    },
                },
            ],
        );
    };

    const handleMoveTopic = (topic: Topic) => {
        Alert.alert('Move topic', `Перемещение топика "${topic.name}" в другую директорию.`);
        setTopicMenuId(null);
    };

    // ---------- Директории ----------
    const handleCreateDirectory = () => {
        Alert.alert('Create directory', 'Здесь будет форма создания директории.');
    };

    const handleUpdateDirectory = (dir: Directory) => {
        Alert.alert('Update directory', `Обновление директории "${dir.name}".`);
        setDirectoryMenuId(null);
    };

    const handleDeleteDirectory = (dir: Directory) => {
        Alert.alert(
            'Delete directory',
            `Удалить директорию "${dir.name}"?`,
            [
                { text: 'Cancel', style: 'cancel', onPress: () => setDirectoryMenuId(null) },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                        setDirectoryMenuId(null);
                    },
                },
            ],
        );
    };

    // ---------- Роли ----------
    const handleCreateRole = () => {
        Alert.alert('Create role', 'Здесь будет форма создания роли.');
    };

    const handleUpdateRole = (role: Role) => {
        Alert.alert('Update role', `Обновление роли "${role.name}".`);
        setRoleMenuId(null);
    };

    const handleDeleteRole = (role: Role) => {
        Alert.alert(
            'Delete role',
            `Удалить роль "${role.name}"?`,
            [
                { text: 'Cancel', style: 'cancel', onPress: () => setRoleMenuId(null) },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                        setRoleMenuId(null);
                    },
                },
            ],
        );
    };

    // ---------- Участники ----------
    const handleAddMember = () => {
        Alert.alert('Add member', 'Здесь будет форма добавления участника.');
    };

    const handleKickMember = (member: ChannelMember) => {
        Alert.alert(
            'Kick member',
            `Выгнать "${member.nickname}" из канала?`,
            [
                { text: 'Cancel', style: 'cancel', onPress: () => setMemberMenuId(null) },
                {
                    text: 'Kick',
                    style: 'destructive',
                    onPress: () => {
                        setMemberMenuId(null);
                    },
                },
            ],
        );
    };

    // ---------- Канал ----------
    const resetDrafts = () => {
        setDraftName(channelName);
        setDraftDescription(channelDescription);
        setDraftAvatar(avatars[0] ?? null);
    };

    const handleUpdateChannel = () => {
        Alert.alert(
            'Save changes',
            `Name: ${draftName}\nDescription: ${draftDescription}\nAvatar: ${draftAvatar ?? 'не выбран'}`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Save',
                    onPress: () => {
                        // TODO: вызов API для сохранения
                    },
                },
            ],
        );
    };

    const handleDeleteChannel = () => {
        Alert.alert(
            'Delete channel',
            'Удалить канал безвозвратно?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => {
                        // TODO: вызов API
                    },
                },
            ],
        );
    };

    // ============================================================
    // RENDER HELPERS
    // ============================================================

    const renderTabs = () => {
        const tabs: { key: SettingsTab; label: string; icon: keyof typeof Feather.glyphMap }[] = [
            { key: 'topics', label: 'Topics', icon: 'message-square' },
            { key: 'directories', label: 'Dirs', icon: 'folder' },
            { key: 'roles', label: 'Roles', icon: 'shield' },
            { key: 'members', label: 'Members', icon: 'users' },
            { key: 'general', label: 'General', icon: 'settings' },
        ];

        return (
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.tabsScroll}
                contentContainerStyle={styles.tabsContent}
            >
                {tabs.map((tab) => (
                    <TouchableOpacity
                        key={tab.key}
                        style={[styles.tab, activeTab === tab.key && styles.tabActive]}
                        onPress={() => setActiveTab(tab.key)}
                        activeOpacity={0.7}
                    >
                        <Feather
                            name={tab.icon}
                            size={15}
                            color={activeTab === tab.key ? '#4ecdc4' : '#8b8f9c'}
                        />
                        <Text
                            style={[
                                styles.tabText,
                                activeTab === tab.key && styles.tabTextActive,
                            ]}
                        >
                            {tab.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>
        );
    };

    // ---------- Topics ----------
    const renderTopics = () => (
        <View>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Topics</Text>
                {canManageTopics && (
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={handleCreateTopic}
                        activeOpacity={0.7}
                    >
                        <Feather name="plus" size={16} color="#0a0c10" />
                        <Text style={styles.actionButtonText}>New topic</Text>
                    </TouchableOpacity>
                )}
            </View>

            {!canManageTopics && (
                <Text style={styles.hintText}>
                    You dont have permission to manage topics.
                </Text>
            )}

            {topics.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Feather name="message-square" size={32} color="#4a4f5e" />
                    <Text style={styles.emptyText}>No topics yet</Text>
                </View>
            ) : (
                topics
                    .slice()
                    .sort((a, b) => a.position - b.position)
                    .map((topic) => (
                        <View key={topic.id} style={styles.listItem}>
                            <View style={styles.listItemLeft}>
                                <View style={styles.itemIconWrapper}>
                                    <Feather
                                        name={topic.is_private ? 'lock' : 'hash'}
                                        size={18}
                                        color="#4ecdc4"
                                    />
                                </View>
                                <View style={styles.itemInfo}>
                                    <Text style={styles.itemTitle} numberOfLines={1}>
                                        {topic.name}
                                    </Text>
                                    <Text style={styles.itemSubtitle} numberOfLines={1}>
                                        {topic.topic_type}
                                        {topic.is_private ? ' · private' : ''}
                                    </Text>
                                </View>
                            </View>
                            {canManageTopics && (
                                <TouchableOpacity
                                    style={styles.menuTrigger}
                                    onPress={() =>
                                        setTopicMenuId(topicMenuId === topic.id ? null : topic.id)
                                    }
                                >
                                    <Feather name="more-vertical" size={18} color="#8b8f9c" />
                                </TouchableOpacity>
                            )}
                            {topicMenuId === topic.id && (
                                <View style={styles.menuPopup}>
                                    <TouchableOpacity
                                        style={styles.menuItem}
                                        onPress={() => handleUpdateTopic(topic)}
                                    >
                                        <Feather name="edit-2" size={14} color="#ffffff" />
                                        <Text style={styles.menuItemText}>Update</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.menuItem}
                                        onPress={() => handleMoveTopic(topic)}
                                    >
                                        <Feather name="move" size={14} color="#ffffff" />
                                        <Text style={styles.menuItemText}>Move to dir</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.menuItem}
                                        onPress={() => handleDeleteTopic(topic)}
                                    >
                                        <Feather name="trash-2" size={14} color="#ff6b6b" />
                                        <Text style={[styles.menuItemText, styles.menuItemDanger]}>
                                            Delete
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    ))
            )}
        </View>
    );

    // ---------- Directories ----------
    const renderDirectories = () => (
        <View>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Directories</Text>
                {canManageTopics && (
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={handleCreateDirectory}
                        activeOpacity={0.7}
                    >
                        <Feather name="plus" size={16} color="#0a0c10" />
                        <Text style={styles.actionButtonText}>New dir</Text>
                    </TouchableOpacity>
                )}
            </View>

            {!canManageTopics && (
                <Text style={styles.hintText}>
                    You dont have permission to manage directories.
                </Text>
            )}

            {directorys.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Feather name="folder" size={32} color="#4a4f5e" />
                    <Text style={styles.emptyText}>No directories yet</Text>
                </View>
            ) : (
                directorys.map((dir) => {
                    const topicsInDir = topics.filter((t) => t.directory_id === dir.id);
                    return (
                        <View key={dir.id} style={styles.listItem}>
                            <View style={styles.listItemLeft}>
                                <View style={styles.itemIconWrapper}>
                                    <Feather name="folder" size={18} color="#4ecdc4" />
                                </View>
                                <View style={styles.itemInfo}>
                                    <Text style={styles.itemTitle} numberOfLines={1}>
                                        {dir.name}
                                    </Text>
                                    <Text style={styles.itemSubtitle}>
                                        {topicsInDir.length} topic
                                        {topicsInDir.length === 1 ? '' : 's'}
                                    </Text>
                                </View>
                            </View>
                            {canManageTopics && (
                                <TouchableOpacity
                                    style={styles.menuTrigger}
                                    onPress={() =>
                                        setDirectoryMenuId(
                                            directoryMenuId === dir.id ? null : dir.id,
                                        )
                                    }
                                >
                                    <Feather name="more-vertical" size={18} color="#8b8f9c" />
                                </TouchableOpacity>
                            )}
                            {directoryMenuId === dir.id && (
                                <View style={styles.menuPopup}>
                                    <TouchableOpacity
                                        style={styles.menuItem}
                                        onPress={() => handleUpdateDirectory(dir)}
                                    >
                                        <Feather name="edit-2" size={14} color="#ffffff" />
                                        <Text style={styles.menuItemText}>Update</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.menuItem}
                                        onPress={() => handleDeleteDirectory(dir)}
                                    >
                                        <Feather name="trash-2" size={14} color="#ff6b6b" />
                                        <Text style={[styles.menuItemText, styles.menuItemDanger]}>
                                            Delete
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    );
                })
            )}
        </View>
    );

    // ---------- Roles ----------
    const renderRoles = () => (
        <View>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Roles</Text>
                {canManageRoles && (
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={handleCreateRole}
                        activeOpacity={0.7}
                    >
                        <Feather name="plus" size={16} color="#0a0c10" />
                        <Text style={styles.actionButtonText}>New role</Text>
                    </TouchableOpacity>
                )}
            </View>

            {!canManageRoles && (
                <Text style={styles.hintText}>
                    You dont have permission to manage roles.
                </Text>
            )}

            {roles.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Feather name="shield" size={32} color="#4a4f5e" />
                    <Text style={styles.emptyText}>No roles yet</Text>
                </View>
            ) : (
                roles.map((role) => (
                    <View key={role.id} style={styles.listItem}>
                        <View style={styles.listItemLeft}>
                            <View
                                style={[
                                    styles.roleColorDot,
                                    { backgroundColor: role.color || '#4ecdc4' },
                                ]}
                            />
                            <View style={styles.itemInfo}>
                                <Text style={styles.itemTitle} numberOfLines={1}>
                                    {role.name}
                                </Text>
                                <Text style={styles.itemSubtitle} numberOfLines={1}>
                                    {role.is_default ? 'default · ' : ''}
                                    {role.is_mentionable ? 'mentionable' : 'not mentionable'}
                                </Text>
                            </View>
                        </View>
                        {canManageRoles && (
                            <TouchableOpacity
                                style={styles.menuTrigger}
                                onPress={() =>
                                    setRoleMenuId(roleMenuId === role.id ? null : role.id)
                                }
                            >
                                <Feather name="more-vertical" size={18} color="#8b8f9c" />
                            </TouchableOpacity>
                        )}
                        {roleMenuId === role.id && (
                            <View style={styles.menuPopup}>
                                <TouchableOpacity
                                    style={styles.menuItem}
                                    onPress={() => handleUpdateRole(role)}
                                >
                                    <Feather name="edit-2" size={14} color="#ffffff" />
                                    <Text style={styles.menuItemText}>Update</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.menuItem}
                                    onPress={() => handleDeleteRole(role)}
                                >
                                    <Feather name="trash-2" size={14} color="#ff6b6b" />
                                    <Text style={[styles.menuItemText, styles.menuItemDanger]}>
                                        Delete
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                ))
            )}
        </View>
    );

    // ---------- Members ----------
    const renderMembers = () => (
        <View>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                    Members ({members.length})
                </Text>
                {canManageMembers && (
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={handleAddMember}
                        activeOpacity={0.7}
                    >
                        <Feather name="user-plus" size={16} color="#0a0c10" />
                        <Text style={styles.actionButtonText}>Add</Text>
                    </TouchableOpacity>
                )}
            </View>

            {!canManageMembers && (
                <Text style={styles.hintText}>
                    You dont have permission to manage members.
                </Text>
            )}

            {members.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Feather name="users" size={32} color="#4a4f5e" />
                    <Text style={styles.emptyText}>No members yet</Text>
                </View>
            ) : (
                members.map((member) => {
                    const role = roles.find((r) => r.id === member.role_id);
                    return (
                        <View key={`${member.channel_id}_${member.user_id}`} style={styles.listItem}>
                            <View style={styles.listItemLeft}>
                                {member.avatar ? (
                                    <Image
                                        source={{ uri: member.avatar }}
                                        style={styles.memberAvatar}
                                    />
                                ) : (
                                    <View style={styles.memberAvatarPlaceholder}>
                                        <Text style={styles.memberAvatarPlaceholderText}>
                                            {member.nickname?.charAt(0).toUpperCase() || '?'}
                                        </Text>
                                    </View>
                                )}
                                <View style={styles.itemInfo}>
                                    <View style={styles.memberNameRow}>
                                        <Text style={styles.itemTitle} numberOfLines={1}>
                                            {member.nickname || 'Unknown'}
                                        </Text>
                                        {member.is_bot && (
                                            <View style={styles.botBadge}>
                                                <Text style={styles.botBadgeText}>BOT</Text>
                                            </View>
                                        )}
                                        {member.is_muted && (
                                            <Feather name="bell-off" size={12} color="#6b7280" />
                                        )}
                                    </View>
                                    <Text style={styles.itemSubtitle} numberOfLines={1}>
                                        {role?.name ?? 'No role'}
                                    </Text>
                                </View>
                            </View>
                            {canManageMembers && (
                                <TouchableOpacity
                                    style={styles.menuTrigger}
                                    onPress={() =>
                                        setMemberMenuId(
                                            memberMenuId === member.user_id ? null : member.user_id,
                                        )
                                    }
                                >
                                    <Feather name="more-vertical" size={18} color="#8b8f9c" />
                                </TouchableOpacity>
                            )}
                            {memberMenuId === member.user_id && (
                                <View style={styles.menuPopup}>
                                    <TouchableOpacity
                                        style={styles.menuItem}
                                        onPress={() => handleKickMember(member)}
                                    >
                                        <Feather name="user-x" size={14} color="#ff6b6b" />
                                        <Text style={[styles.menuItemText, styles.menuItemDanger]}>
                                            Kick
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    );
                })
            )}
        </View>
    );

    // ---------- General ----------
    const renderGeneral = () => (
        <View>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Channel</Text>
            </View>

            {!canManageChannel && (
                <Text style={styles.hintText}>
                    You dont have permission to manage this channel.
                </Text>
            )}

            {/* Аватар */}
            <View style={styles.editSection}>
                <Text style={styles.editLabel}>Channel avatar</Text>
                <View style={styles.avatarPickerRow}>
                    <View style={styles.avatarPreviewWrapper}>
                        {draftAvatar ? (
                            <Image source={{ uri: draftAvatar }} style={styles.avatarPreview} />
                        ) : (
                            <View style={styles.avatarPreviewPlaceholder}>
                                <Feather name="image" size={24} color="#4a4f5e" />
                            </View>
                        )}
                    </View>
                    <View style={styles.avatarActions}>
                        <TouchableOpacity
                            style={styles.avatarActionButton}
                            disabled={!canManageChannel}
                            onPress={() => {
                                // TODO: открыть выбор изображения
                                Alert.alert('Pick image', 'Здесь будет выбор изображения из галереи.');
                            }}
                            activeOpacity={0.7}
                        >
                            <Feather name="upload" size={14} color="#4ecdc4" />
                            <Text style={styles.avatarActionText}>Upload</Text>
                        </TouchableOpacity>
                        {draftAvatar && (
                            <TouchableOpacity
                                style={styles.avatarActionButton}
                                disabled={!canManageChannel}
                                onPress={() => setDraftAvatar(null)}
                                activeOpacity={0.7}
                            >
                                <Feather name="x" size={14} color="#ff6b6b" />
                                <Text style={[styles.avatarActionText, { color: '#ff6b6b' }]}>
                                    Remove
                                </Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>

                {avatars.length > 0 && (
                    <>
                        <Text style={styles.editHint}>Or choose from existing:</Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.avatarList}
                        >
                            {avatars.map((uri) => (
                                <TouchableOpacity
                                    key={uri}
                                    onPress={() => setDraftAvatar(uri)}
                                    style={[
                                        styles.avatarOption,
                                        draftAvatar === uri && styles.avatarOptionActive,
                                    ]}
                                    activeOpacity={0.7}
                                >
                                    <Image source={{ uri }} style={styles.avatarOptionImage} />
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </>
                )}
            </View>

            {/* Название */}
            <View style={styles.editSection}>
                <Text style={styles.editLabel}>Channel name</Text>
                <TextInput
                    style={styles.textInput}
                    value={draftName}
                    onChangeText={setDraftName}
                    placeholder="Enter channel name"
                    placeholderTextColor="#4a4f5e"
                    maxLength={64}
                    editable={canManageChannel}
                />
                <Text style={styles.inputHint}>{draftName.length}/64</Text>
            </View>

            {/* Описание */}
            <View style={styles.editSection}>
                <Text style={styles.editLabel}>Description</Text>
                <TextInput
                    style={[styles.textInput, styles.textArea]}
                    value={draftDescription}
                    onChangeText={setDraftDescription}
                    placeholder="Describe your channel..."
                    placeholderTextColor="#4a4f5e"
                    multiline
                    numberOfLines={4}
                    maxLength={256}
                    editable={canManageChannel}
                />
                <Text style={styles.inputHint}>{draftDescription.length}/256</Text>
            </View>

            {/* Действия */}
            {canManageChannel && (
                <View style={styles.editActions}>
                    <TouchableOpacity
                        style={styles.cancelEditButton}
                        onPress={resetDrafts}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.cancelEditText}>Reset</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.saveEditButton}
                        onPress={handleUpdateChannel}
                        activeOpacity={0.7}
                    >
                        <Feather name="check" size={16} color="#0a0c10" />
                        <Text style={styles.saveEditText}>Save changes</Text>
                    </TouchableOpacity>
                </View>
            )}

            {/* Опасная зона */}
            {canManageChannel && (
                <View style={styles.dangerZone}>
                    <Text style={styles.dangerZoneTitle}>Danger zone</Text>
                    <TouchableOpacity
                        style={styles.dangerZoneButton}
                        onPress={handleDeleteChannel}
                        activeOpacity={0.7}
                    >
                        <Feather name="trash-2" size={16} color="#ff6b6b" />
                        <Text style={styles.dangerZoneButtonText}>Delete channel</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );

    const renderContent = () => {
        switch (activeTab) {
            case 'topics':
                return renderTopics();
            case 'directories':
                return renderDirectories();
            case 'roles':
                return renderRoles();
            case 'members':
                return renderMembers();
            case 'general':
                return renderGeneral();
            default:
                return null;
        }
    };

    return (
        <Modal
            visible={visible}
            transparent={true}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerLeft}>
                            <Feather name="sliders" size={20} color="#4ecdc4" />
                            <Text style={styles.headerTitle}>Channel settings</Text>
                        </View>
                        <TouchableOpacity
                            style={styles.closeButton}
                            onPress={onClose}
                            activeOpacity={0.7}
                        >
                            <Feather name="x" size={22} color="#ffffff" />
                        </TouchableOpacity>
                    </View>

                    {/* Tabs */}
                    {renderTabs()}

                    {/* Content */}
                    <ScrollView
                        style={styles.contentScroll}
                        contentContainerStyle={styles.contentContainer}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {renderContent()}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 16,
    },

    modalContainer: {
        width: '100%',
        maxWidth: 560,
        height: '92%',
        backgroundColor: '#0a0c10',
        borderRadius: 18,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.06)',
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 10,
    },

    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 18,
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },

    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },

    headerTitle: {
        fontSize: 18,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
    },

    closeButton: {
        padding: 4,
    },

    tabsScroll: {
        maxHeight: 52,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },

    tabsContent: {
        paddingHorizontal: 12,
        paddingVertical: 8,
        gap: 6,
        alignItems: 'center',
    },

    tab: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
    },

    tabActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.12)',
    },

    tabText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
    },

    tabTextActive: {
        color: '#4ecdc4',
        fontWeight: '600',
    },

    contentScroll: {
        flex: 1,
    },

    contentContainer: {
        padding: 16,
        paddingBottom: 28,
    },

    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },

    sectionTitle: {
        fontSize: 15,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
        letterSpacing: 0.2,
    },

    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: '#4ecdc4',
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 10,
    },

    actionButtonText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#0a0c10',
        fontWeight: '700',
    },

    hintText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
        marginBottom: 12,
        lineHeight: 16,
    },

    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 40,
        gap: 10,
    },

    emptyText: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
    },

    // ---------- List items ----------
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#14181f',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 14,
        marginBottom: 8,
        position: 'relative',
    },

    listItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        minWidth: 0,
    },

    itemIconWrapper: {
        width: 38,
        height: 38,
        borderRadius: 10,
        backgroundColor: 'rgba(78, 205, 196, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },

    itemInfo: {
        flex: 1,
        minWidth: 0,
    },

    itemTitle: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
        marginBottom: 2,
    },

    itemSubtitle: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
    },

    menuTrigger: {
        padding: 6,
        marginLeft: 8,
    },

    // ---------- Popup menu ----------
    menuPopup: {
        position: 'absolute',
        top: 48,
        right: 12,
        backgroundColor: '#1c2129',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        paddingVertical: 4,
        minWidth: 160,
        zIndex: 100,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },

    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 10,
        paddingHorizontal: 12,
    },

    menuItemText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
    },

    menuItemDanger: {
        color: '#ff6b6b',
    },

    // ---------- Roles ----------
    roleColorDot: {
        width: 14,
        height: 14,
        borderRadius: 7,
        marginRight: 12,
        marginLeft: 4,
    },

    // ---------- Members ----------
    memberAvatar: {
        width: 38,
        height: 38,
        borderRadius: 19,
        marginRight: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
    },

    memberAvatarPlaceholder: {
        width: 38,
        height: 38,
        borderRadius: 19,
        marginRight: 12,
        backgroundColor: '#4ecdc4',
        justifyContent: 'center',
        alignItems: 'center',
    },

    memberAvatarPlaceholderText: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0a0c10',
    },

    memberNameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 2,
    },

    botBadge: {
        backgroundColor: 'rgba(78, 205, 196, 0.15)',
        borderRadius: 4,
        paddingHorizontal: 5,
        paddingVertical: 1,
    },

    botBadgeText: {
        fontSize: 9,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        fontWeight: '700',
    },

    // ---------- General ----------
    editSection: {
        marginBottom: 18,
    },

    editLabel: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        marginBottom: 8,
        fontWeight: '600',
    },

    editHint: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
        marginTop: 12,
        marginBottom: 8,
    },

    avatarPickerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
    },

    avatarPreviewWrapper: {
        width: 72,
        height: 72,
        borderRadius: 18,
        overflow: 'hidden',
        backgroundColor: '#14181f',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },

    avatarPreview: {
        width: 72,
        height: 72,
        borderRadius: 18,
    },

    avatarPreviewPlaceholder: {
        width: 72,
        height: 72,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
    },

    avatarActions: {
        gap: 8,
    },

    avatarActionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },

    avatarActionText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        fontWeight: '600',
    },

    avatarList: {
        gap: 10,
    },

    avatarOption: {
        width: 48,
        height: 48,
        borderRadius: 12,
        overflow: 'hidden',
        borderWidth: 2,
        borderColor: 'transparent',
    },

    avatarOptionActive: {
        borderColor: '#4ecdc4',
    },

    avatarOptionImage: {
        width: 48,
        height: 48,
        borderRadius: 10,
    },

    textInput: {
        backgroundColor: '#14181f',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        borderRadius: 12,
        paddingHorizontal: 14,
        paddingVertical: 12,
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
    },

    textArea: {
        minHeight: 96,
        textAlignVertical: 'top',
    },

    inputHint: {
        fontSize: 11,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
        textAlign: 'right',
        marginTop: 4,
    },

    editActions: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 8,
        marginBottom: 24,
    },

    cancelEditButton: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.04)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },

    cancelEditText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        fontWeight: '600',
    },

    saveEditButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: '#4ecdc4',
    },

    saveEditText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#0a0c10',
        fontWeight: '700',
    },

    dangerZone: {
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.05)',
        paddingTop: 16,
        gap: 10,
    },

    dangerZoneTitle: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#ff6b6b',
        fontWeight: '700',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },

    dangerZoneButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 107, 107, 0.08)',
        borderWidth: 1,
        borderColor: 'rgba(255, 107, 107, 0.25)',
    },

    dangerZoneButtonText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#ff6b6b',
        fontWeight: '600',
    },
});
