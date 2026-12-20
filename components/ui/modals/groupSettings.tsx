import { useAppAlert } from "@/alert/Alert";
import { uploadToFileStorage } from "@/api/fileStorage";
import { deleteGroup, getAllGroupMembers, kickMemberFromGroup, leaveGroup, updateGroup } from "@/api/groups";
import { Group, GroupMember } from "@/dto/group";
import Feather from "@expo/vector-icons/Feather";
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    Image,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

type SettingsSection = 'general' | 'members';

type MenuTarget =
    | { kind: 'member'; id: string }
    | null;

const isValidUri = (uri: unknown): uri is string =>
    typeof uri === 'string' && uri.trim().length > 0;

async function openGallery(): Promise<string | null> {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
        return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
    });

    if (result.canceled || !result.assets?.[0]) return null;
    return result.assets[0].uri;
}

export function GroupSettings(props: {
    visible: boolean;
    onClose: () => void;
    group: Group;
    permission?: string;
}) {
    const { visible, onClose, group, permission = '' } = props;

    const alert = useAppAlert();

    const avatarsList = useMemo(() => {
        if (!group.avatar_links) return [];
        return Array.isArray(group.avatar_links)
            ? group.avatar_links
            : [group.avatar_links];
    }, [group.avatar_links]);

    // ---- Состояние ----
    const [activeSection, setActiveSection] = useState<SettingsSection>('general');
    const [menuTarget, setMenuTarget] = useState<MenuTarget>(null);
    const [busy, setBusy] = useState<string | null>(null);

    // ---- Локальные списки ----
    const [groupMembers, setGroupMembers] = useState<GroupMember[]>([]);
    const [isLoadingMembers, setIsLoadingMembers] = useState(false);

    // ---- Аватары ----
    const [groupAvatars, setGroupAvatars] = useState<string[]>(avatarsList);

    useEffect(() => {
        setGroupAvatars(avatarsList);
    }, [avatarsList]);

    // ---- Драфты группы ----
    const [groupName, setGroupName] = useState(group.name || '');
    const [groupDescription, setGroupDescription] = useState('');
    const [groupAvatar, setGroupAvatar] = useState<string | null>(avatarsList[0] ?? null);

    useEffect(() => {
        setGroupName(group.name || '');
        setGroupDescription('');
        setGroupAvatar(avatarsList[0] ?? null);
    }, [group.name, avatarsList]);

    useEffect(() => {
        setMenuTarget(null);
    }, [activeSection, visible]);

    const isFetchingRef = useRef(false);
    const closeMenu = useCallback(() => setMenuTarget(null), []);

    const withBusy = useCallback(async (key: string, fn: () => Promise<void>) => {
        setBusy(key);
        try {
            await fn();
        } catch (e) {
            console.error(`[GroupSettings] ${key} failed`, e);
            alert.show({
                type: 'error',
                title: 'Error',
                message: e instanceof Error ? e.message : String(e),
            });
        } finally {
            setBusy(null);
        }
    }, [alert]);

    const applyAvatars = useCallback((next: string[]) => {
        setGroupAvatars(next);
    }, []);

    // ---- Разрешения ----
    const canManageChannel = useMemo(() => {
        if (!permission) return false;
        return (parseInt(permission, 10) & (1 << 2)) === (1 << 2);
    }, [permission]);

    const canKickMember = useMemo(() => {
        if (!permission) return false;
        return (parseInt(permission, 10) & (1 << 0)) === (1 << 0);
    }, [permission]);

    // ---- Загрузка участников ----
    const loadMembers = useCallback(async () => {
        if (isFetchingRef.current) return;
        isFetchingRef.current = true;
        setIsLoadingMembers(true);
        try {
            const members = await getAllGroupMembers(group.id);
            setGroupMembers(members);
        } catch (e) {
            console.error('[GroupSettings] load members error', e);
            alert.show({
                type: 'error',
                title: 'Error',
                message: e instanceof Error ? e.message : String(e),
            });
        } finally {
            isFetchingRef.current = false;
            setIsLoadingMembers(false);
        }
    }, [group.id, alert]);

    useEffect(() => {
        if (visible && activeSection === 'members') {
            void loadMembers();
        }
    }, [visible, activeSection, loadMembers]);

    // ============================================================
    // ГРУППА
    // ============================================================
    const resetDrafts = useCallback(() => {
        setGroupName(group.name || '');
        setGroupDescription('');
        setGroupAvatar(groupAvatars[0] ?? null);
    }, [group.name, groupAvatars]);

    const uploadAvatar = useCallback(async (uri: string, name: string): Promise<string | null> => {
        try {
            const uploaded = await uploadToFileStorage(
                [{ uri, name, type: 'image/jpeg' }],
                'avatar',
            );
            const fileUrl = uploaded.files?.[0]?.url;
            if (!fileUrl) {
                throw new Error('Storage did not return a file path');
            }
            return fileUrl;
        } catch (error) {
            console.error('[uploadAvatar] error:', error);
            return null;
        }
    }, []);

    const handlePickAvatar = useCallback(async () => {
        if (!canManageChannel) return;

        const uri = await openGallery();
        if (!uri) return;

        setGroupAvatar(uri);
    }, [canManageChannel]);

    const handleSaveChanges = useCallback(() => {
        if (!canManageChannel) return;

        alert.show({
            type: 'confirm',
            title: 'Save changes',
            message: 'Apply these changes to the group?',
            details: [
                { label: 'Name', value: groupName },
                { label: 'Description', value: groupDescription || '—' },
                { label: 'Avatar', value: groupAvatar ?? 'none' },
            ],
            buttons: [
                { text: 'Cancel', variant: 'secondary' },
                {
                    text: 'Save',
                    variant: 'primary',
                    onPress: () =>
                        void withBusy('group-save', async () => {
                            // 1) Если аватар локальный — грузим
                            let avatarUrl: string | null = groupAvatar;
                            const isLocalAvatar =
                                isValidUri(groupAvatar) && !/^https?:\/\//i.test(groupAvatar);

                            if (isLocalAvatar) {
                                avatarUrl = await uploadAvatar(groupAvatar, 'group-avatar.jpg');
                                if (!avatarUrl) {
                                    throw new Error('Failed to upload avatar');
                                }
                            }

                            // 2) Собираем новый массив: новая аватарка — нулевой элемент
                            const existing = groupAvatars.filter(isValidUri);
                            let nextAvatars: string[];

                            if (avatarUrl) {
                                nextAvatars = [
                                    avatarUrl,
                                    ...existing.filter((u) => u !== avatarUrl),
                                ];
                            } else {
                                nextAvatars = [];
                            }

                            // 3) Отправляем на бэкенд
                            await updateGroup({
                                id: group.id,
                                name: groupName.trim(),
                                description: groupDescription.trim(),
                                avatar_links: nextAvatars,
                            } as any);

                            // 4) Локально обновляем
                            applyAvatars(nextAvatars);
                            setGroupAvatar(nextAvatars[0] ?? null);

                            alert.show({
                                type: 'success',
                                title: 'Saved',
                                message: 'Group updated.',
                            });
                        }),
                },
            ],
        });
    }, [
        canManageChannel,
        group.id,
        groupName,
        groupDescription,
        groupAvatar,
        groupAvatars,
        uploadAvatar,
        withBusy,
        alert,
        applyAvatars,
    ]);

    const handleDeleteGroup = useCallback(() => {
        alert.show({
            type: 'confirm',
            title: 'Delete group',
            message: 'Delete this group permanently?',
            buttons: [
                { text: 'Cancel', variant: 'secondary' },
                {
                    text: 'Delete',
                    variant: 'destructive',
                    onPress: () =>
                        void withBusy('group-delete', async () => {
                            await deleteGroup({ id: group.id } as any);
                            onClose();
                        }),
                },
            ],
        });
    }, [group.id, withBusy, onClose, alert]);

    const handleLeaveGroup = useCallback(() => {
        alert.show({
            type: 'confirm',
            title: 'Leave group',
            message: 'Are you sure you want to leave?',
            buttons: [
                { text: 'Cancel', variant: 'secondary' },
                {
                    text: 'Leave',
                    variant: 'destructive',
                    onPress: () =>
                        void withBusy('group-leave', async () => {
                            await leaveGroup(group.id);
                            onClose();
                        }),
                },
            ],
        });
    }, [group.id, withBusy, onClose, alert]);

    // ============================================================
    // УЧАСТНИКИ
    // ============================================================
    const handleKick = useCallback((member: GroupMember) => {
        alert.show({
            type: 'confirm',
            title: 'Kick member',
            message: `Remove ${member.name || 'this user'} from the group?`,
            buttons: [
                { text: 'Cancel', variant: 'secondary' },
                {
                    text: 'Kick',
                    variant: 'destructive',
                    onPress: () =>
                        void withBusy('member-kick', async () => {
                            await kickMemberFromGroup({
                                group_id: group.id,
                                user_id: member.user_id,
                            } as any);
                            setGroupMembers((prev) =>
                                prev.filter((m) => m.user_id !== member.user_id),
                            );
                        }),
                },
            ],
        });
        closeMenu();
    }, [group.id, withBusy, closeMenu, alert]);

    // ============================================================
    // RENDER
    // ============================================================
    const renderTabs = () => {
        const tabs: { key: SettingsSection; label: string; icon: keyof typeof Feather.glyphMap }[] = [
            { key: 'general', label: 'General', icon: 'settings' },
            { key: 'members', label: 'Members', icon: 'users' },
        ];

        return (
            <View style={styles.tabsContainer}>
                {tabs.map((tab) => {
                    const isActive = activeSection === tab.key;
                    return (
                        <TouchableOpacity
                            key={tab.key}
                            style={[styles.tab, isActive && styles.tabActive]}
                            onPress={() => setActiveSection(tab.key)}
                            activeOpacity={0.7}
                        >
                            <Feather
                                name={tab.icon}
                                size={15}
                                color={isActive ? '#4ecdc4' : '#8b8f9c'}
                            />
                            <Text
                                style={[styles.tabText, isActive && styles.tabTextActive]}
                                numberOfLines={1}
                            >
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        );
    };

    // ---------- General ----------
    const renderGeneral = () => (
        <View>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Group</Text>
            </View>

            {!canManageChannel && (
                <Text style={styles.hintText}>
                    You dont have permission to manage this group.
                </Text>
            )}

            <View style={styles.editSection}>
                <Text style={styles.editLabel}>Group avatar</Text>
                <View style={styles.avatarPickerRow}>
                    <View style={styles.avatarPreviewWrapper}>
                        {isValidUri(groupAvatar) ? (
                            <Image source={{ uri: groupAvatar }} style={styles.avatarPreview} />
                        ) : (
                            <View style={styles.avatarPreviewPlaceholder}>
                                <Feather name="image" size={24} color="#4a4f5e" />
                            </View>
                        )}
                    </View>

                    {canManageChannel && (
                        <View style={styles.avatarActions}>
                            <TouchableOpacity
                                style={styles.avatarActionButton}
                                disabled={busy === 'avatar-upload'}
                                onPress={() => void handlePickAvatar()}
                                activeOpacity={0.7}
                            >
                                {busy === 'avatar-upload' ? (
                                    <ActivityIndicator size="small" color="#4ecdc4" />
                                ) : (
                                    <>
                                        <Feather name="upload" size={14} color="#4ecdc4" />
                                        <Text style={styles.avatarActionText}>Upload</Text>
                                    </>
                                )}
                            </TouchableOpacity>
                            {isValidUri(groupAvatar) && (
                                <TouchableOpacity
                                    style={styles.avatarActionButton}
                                    onPress={() => setGroupAvatar(null)}
                                    activeOpacity={0.7}
                                >
                                    <Feather name="x" size={14} color="#ff6b6b" />
                                    <Text style={[styles.avatarActionText, { color: '#ff6b6b' }]}>
                                        Remove
                                    </Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                </View>

                {groupAvatars.filter(isValidUri).length > 0 && (
                    <>
                        <Text style={styles.editHint}>Or choose from existing:</Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.avatarList}
                        >
                            {groupAvatars.filter(isValidUri).map((uri) => (
                                <TouchableOpacity
                                    key={uri}
                                    disabled={!canManageChannel}
                                    onPress={() => setGroupAvatar(uri)}
                                    style={[
                                        styles.avatarOption,
                                        groupAvatar === uri && styles.avatarOptionActive,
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

            <View style={styles.editSection}>
                <Text style={styles.editLabel}>Group name</Text>
                <TextInput
                    style={styles.textInput}
                    value={groupName}
                    onChangeText={setGroupName}
                    placeholder="Enter group name"
                    placeholderTextColor="#4a4f5e"
                    maxLength={64}
                    editable={canManageChannel}
                />
                {canManageChannel && (
                    <Text style={styles.inputHint}>{groupName.length}/64</Text>
                )}
            </View>

            <View style={styles.editSection}>
                <Text style={styles.editLabel}>Description</Text>
                <TextInput
                    style={[styles.textInput, styles.textArea]}
                    value={groupDescription}
                    onChangeText={setGroupDescription}
                    placeholder="Describe your group..."
                    placeholderTextColor="#4a4f5e"
                    multiline
                    numberOfLines={4}
                    maxLength={256}
                    editable={canManageChannel}
                />
                {canManageChannel && (
                    <Text style={styles.inputHint}>{groupDescription.length}/256</Text>
                )}
            </View>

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
                        onPress={handleSaveChanges}
                        disabled={busy === 'group-save'}
                        activeOpacity={0.7}
                    >
                        {busy === 'group-save' ? (
                            <ActivityIndicator size="small" color="#0a0c10" />
                        ) : (
                            <>
                                <Feather name="check" size={16} color="#0a0c10" />
                                <Text style={styles.saveEditText}>Save changes</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            )}

            <View style={styles.dangerZone}>
                <Text style={styles.dangerZoneTitle}>Danger zone</Text>
                {canManageChannel ? (
                    <TouchableOpacity
                        style={styles.dangerZoneButton}
                        onPress={handleDeleteGroup}
                        activeOpacity={0.7}
                    >
                        <Feather name="trash-2" size={16} color="#ff6b6b" />
                        <Text style={styles.dangerZoneButtonText}>Delete group</Text>
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={styles.dangerZoneButton}
                        onPress={handleLeaveGroup}
                        activeOpacity={0.7}
                    >
                        <Feather name="log-out" size={16} color="#ff6b6b" />
                        <Text style={styles.dangerZoneButtonText}>Leave group</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );

    // ---------- Member row ----------
    const renderMemberRow = (member: GroupMember) => {
        const isMenuOpen = menuTarget?.kind === 'member' && menuTarget.id === member.user_id;

        return (
            <View key={member.user_id} style={styles.listItem}>
                <View style={styles.listItemLeft}>
                    {isValidUri(member.avatar) ? (
                        <Image
                            source={{ uri: member.avatar }}
                            style={styles.memberAvatar}
                        />
                    ) : (
                        <View style={styles.memberAvatarPlaceholder}>
                            <Text style={styles.memberAvatarPlaceholderText}>
                                {member.name?.charAt(0).toUpperCase() || '?'}
                            </Text>
                        </View>
                    )}

                    <View style={styles.itemInfo}>
                        <View style={styles.memberNameRow}>
                            <Text style={styles.itemTitle} numberOfLines={1}>
                                {member.name || 'Unknown'}
                            </Text>
                            {member.is_admin && (
                                <View style={styles.adminBadge}>
                                    <Text style={styles.adminBadgeText}>ADMIN</Text>
                                </View>
                            )}
                            {member.is_muted && (
                                <View style={styles.mutedBadge}>
                                    <Text style={styles.mutedBadgeText}>MUTED</Text>
                                </View>
                            )}
                        </View>
                        <Text style={styles.itemSubtitle}>
                            {member.is_admin ? 'Administrator' : 'Member'}
                        </Text>
                    </View>
                </View>

                {canKickMember && !member.is_admin && (
                    <TouchableOpacity
                        style={styles.menuTrigger}
                        onPress={() =>
                            setMenuTarget(isMenuOpen ? null : { kind: 'member', id: member.user_id })
                        }
                    >
                        <Feather name="more-vertical" size={18} color="#8b8f9c" />
                    </TouchableOpacity>
                )}

                {isMenuOpen && (
                    <View style={styles.menuPopup}>
                        <TouchableOpacity
                            style={styles.menuItem}
                            onPress={() => handleKick(member)}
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
    };

    // ---------- Members ----------
    const renderMembers = () => (
        <View>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                    Members {!isLoadingMembers && `(${groupMembers.length})`}
                </Text>
            </View>

            {!canKickMember && (
                <Text style={styles.hintText}>
                    You dont have permission to manage members.
                </Text>
            )}

            {isLoadingMembers ? (
                <View style={styles.emptyContainer}>
                    <ActivityIndicator size="large" color="#4ecdc4" />
                    <Text style={styles.emptyText}>Loading members...</Text>
                </View>
            ) : groupMembers.length === 0 ? (
                <View style={styles.emptyContainer}>
                    <Feather name="users" size={32} color="#4a4f5e" />
                    <Text style={styles.emptyText}>No members found</Text>
                </View>
            ) : (
                groupMembers.map(renderMemberRow)
            )}
        </View>
    );

    return (
        <Modal
            transparent
            visible={visible}
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>
                    <View style={styles.header}>
                        <View style={styles.headerLeft}>
                            <Feather name="sliders" size={20} color="#4ecdc4" />
                            <Text style={styles.headerTitle}>Group settings</Text>
                        </View>
                        <TouchableOpacity
                            onPress={onClose}
                            style={styles.closeButton}
                            activeOpacity={0.7}
                        >
                            <Feather name="x" size={22} color="#ffffff" />
                        </TouchableOpacity>
                    </View>

                    {renderTabs()}

                    <ScrollView
                        style={styles.contentScroll}
                        contentContainerStyle={styles.contentContainer}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        onScrollBeginDrag={closeMenu}
                    >
                        <Pressable onPress={closeMenu}>
                            {activeSection === 'general' ? renderGeneral() : renderMembers()}
                        </Pressable>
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
        height: '88%',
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
    tabsContainer: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingVertical: 10,
        gap: 8,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        overflow: 'hidden',
    },
    tabActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.12)',
    },
    tabText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
        flexShrink: 1,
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
        paddingVertical: 48,
        gap: 10,
    },
    emptyText: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
    },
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
    memberAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
    },
    memberAvatarPlaceholder: {
        width: 40,
        height: 40,
        borderRadius: 20,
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
    adminBadge: {
        backgroundColor: 'rgba(78, 205, 196, 0.15)',
        borderRadius: 4,
        paddingHorizontal: 5,
        paddingVertical: 1,
    },
    adminBadgeText: {
        fontSize: 9,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        fontWeight: '700',
    },
    mutedBadge: {
        backgroundColor: 'rgba(255, 107, 107, 0.15)',
        borderRadius: 4,
        paddingHorizontal: 5,
        paddingVertical: 1,
    },
    mutedBadgeText: {
        fontSize: 9,
        fontFamily: 'MyCustomFont',
        color: '#ff6b6b',
        fontWeight: '700',
    },
    menuTrigger: { padding: 6, marginLeft: 8 },
    menuPopup: {
        position: 'absolute',
        top: 48,
        right: 12,
        backgroundColor: '#1c2129',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        paddingVertical: 4,
        minWidth: 140,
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
    menuItemDanger: { color: '#ff6b6b' },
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
